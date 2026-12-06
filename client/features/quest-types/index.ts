// Lot Q1, quest types and cycles: the seven types are seen everywhere a quest is shown. A pill per type (a glyph and a
// word, so it reads without colour), the journal sections (Today, Repeatables, Repairs, System, Personal, then the
// campaign's acts), the tracker ordered by type (each type its own share: the dailies never push the campaign out), the time a
// daily resets (a clock time, never a countdown), the "Turn in" button and the "to redo" mark.
// It only registers (sections, decorators) and touches the journal and the tracker after the core drew them.

import "./style.css";
import type { QuestType, QuestView } from "../../../core/quests/standard";
import { registerJournalSection, registerPoll, registerQuestDecorator, type App, type Feature, type QuestPlace } from "../../app/registry";
import { SECTIONS, TYPE_META, sectionOf, stateLine, timeLine, trackerPlan, type Line } from "./model";

export function init(app: App) {
  const { el, button } = app.ui;
  const tz = (now: number) => -new Date(now).getTimezoneOffset();
  const say = (l: Line | null) => l ? app.T(l.key, l.vars) : "";
  const typeName = (t: QuestType) => app.T(`qt.${t}`);

  /** The pill of a type: its glyph and its word. */
  const pill = (t: QuestType, short = false) => {
    const p = el("span", `qt-pill qt-${t}`);
    p.dataset.qtype = t;
    p.title = typeName(t);
    p.append(el("span", "qt-glyph", TYPE_META[t].glyph));
    if (!short) p.append(el("span", "qt-word", typeName(t)));
    return p;
  };
  const turnIn = (v: QuestView) => button(app.T("qt.turnIn"), "btn primary qt-turnin", () => {
    const xp = Math.min(30, v.quest.reward.xp);
    if (app.save.completeQuest(v.quest.uid)) app.ui.toast(app.T("qt.turnedIn", { xp }));
  });

  // ------------------------------------------------------------ decorators: card, tracker, detail

  registerQuestDecorator((v: QuestView, where: QuestPlace, node: HTMLElement) => {
    const now = Date.now();
    node.classList.add("qt", `qt-${v.type}`);
    node.dataset.qtype = v.type;
    if (v.reopened) node.classList.add("qt-redo");
    if (where === "card") {
      const row = el("div", "qt-row");
      row.append(pill(v.type));
      const state = stateLine(v);
      if (state) row.append(el("span", `qt-state${v.reopened ? " qt-redo-mark" : ""}`, say(state)));
      const time = timeLine(v, now, tz(now), app.S.lang);
      if (time) row.append(el("span", "qt-time", say(time)));
      node.querySelector("b")?.after(row);
    } else if (where === "tracker") {
      // No type pill in the tracker (four short lines); the journal tells the types.
      if (v.reopened) node.querySelector("b")?.append(el("span", "qt-redo-mark", app.T("qt.redo")));
    } else {
      const row = el("div", "qt-row qt-detail");
      row.append(pill(v.type));
      const state = stateLine(v);
      if (state) row.append(el("span", `qt-state${v.reopened ? " qt-redo-mark" : ""}`, say(state)));
      const time = timeLine(v, now, tz(now), app.S.lang);
      if (time) row.append(el("span", "qt-time", say(time)));
      // The quest's one line of facts (type, reward, progress) takes the pill first; else under the title.
      const meta = node.querySelector(".qMeta"), h2 = node.querySelector("h2");
      let after: Element = row;
      if (meta) { meta.prepend(...row.childNodes); meta.classList.add("qt-detail"); after = meta; }
      else if (h2) h2.after(row); else node.prepend(row);
      if (v.type === "daily") after.after(el("p", "gloss qt-note", app.T("qt.resetNote")));
      if (v.reopened) after.after(el("div", "note qt-note", app.T("qt.redoNote")));
      if (v.type === "repeatable" && v.ready) (meta ?? row).append(turnIn(v));
    }
  });

  // ------------------------------------------------------------ the clock

  // The core evaluates again when the server says something changed; a daily's reset or a repeatable's rest ending is
  // a change of the clock only. This poll asks for an evaluation once such a time has passed (then the times move on).
  registerPoll(15_000, async () => {
    const now = Date.now();
    return ((app.S.ev?.views ?? []) as QuestView[]).some(v => !!v.resetsAt && v.resetsAt <= now);
  });

  // ------------------------------------------------------------ journal sections

  for (const id of SECTIONS) {
    const type = id as QuestType;
    registerJournalSection({
      id: `qt-${id}`, order: TYPE_META[type].order,
      title: () => `${TYPE_META[type].glyph} ${app.T(`qt.section.${id}`)}`,
      match: v => sectionOf(v) === id && v.status !== "unavailable",
      header: id === "daily" ? box => box.append(el("small", "gloss qt-section-note", app.T("qt.resetNote"))) : undefined,
    });
  }

  /**
   * After the core drew the journal: a quest shown in a section is not shown again in its act, an act left empty
   * loses its heading, and a "Campaign" heading is put above the acts.
   */
  function tidyJournal() {
    const left = document.querySelector<HTMLElement>("#winBody .cols > .col");
    if (!left || left.dataset.qt) return;
    left.dataset.qt = "1";
    const seen = new Set<string>();
    for (const c of [...left.querySelectorAll<HTMLElement>(".qcard[data-uid]")]) {
      const uid = c.dataset.uid!;
      if (!seen.has(uid)) { seen.add(uid); continue; }
      // The core marks the selected quest after drawing the sections: the mark moves to the card that stays.
      if (c.classList.contains("sel")) left.querySelector(`.qcard[data-uid="${CSS.escape(uid)}"]`)?.classList.add("sel");
      c.remove();
    }
    const heads = [...left.querySelectorAll<HTMLElement>(".actHead:not([data-section])")];
    for (const h of heads) {
      let n = h.nextElementSibling, cards = 0;
      while (n && !n.classList.contains("actHead")) { if (n.classList.contains("qcard")) cards++; n = n.nextElementSibling; }
      if (cards) continue;
      if (h.nextElementSibling?.matches("small.gloss")) h.nextElementSibling.remove();
      h.remove();
    }
    const first = left.querySelector<HTMLElement>(".actHead:not([data-section])");
    if (first && left.querySelector(".actHead[data-section^='qt-']")) {
      const h = el("div", "actHead qt-campaign-head", `${TYPE_META.campaign.glyph} ${app.T("qt.section.campaign")}`);
      h.dataset.section = "qt-campaign";
      first.before(h);
    }
  }

  /** A tracker line for a quest the core did not pick: same look as the core's (title, count, next step, bar). */
  function trackerLine(v: QuestView, now: number) {
    const b = el("button", "tq qt-extra");
    b.dataset.uid = v.quest.uid;
    const head = el("b", "", app.L(v.quest.title));
    head.append(el("span", "", `${v.done}/${v.total}`));
    const next = v.steps.find(s => !s.step.optional && (s.status === "open" || s.status === "failing"));
    const line = say(stateLine(v)) || (next ? app.T("ui.next", { step: app.L(next.step.title) }) : "") || say(timeLine(v, now, tz(now), app.S.lang));
    const bar = el("div", "bar"), fill = el("i");
    fill.style.width = `${Math.round(Math.min(1, v.done / Math.max(v.total, 1)) * 100)}%`;
    bar.append(fill);
    b.append(head, el("small", "", line), bar);
    b.onclick = () => { app.S.win = { tab: "quests", uid: v.quest.uid, branch: v.branch.id, picked: true }; app.ui.openWindow("quests"); };
    b.classList.add("qt", `qt-${v.type}`);
    b.dataset.qtype = v.type;
    if (v.reopened) head.append(el("span", "qt-redo-mark", app.T("qt.redo")));
    return b;
  }

  /**
   * After the core drew the tracker: the list is grouped by type, each type with its own share (trackerPlan), so the
   * dailies never push the campaign out. The core's own lines are kept when it drew them.
   */
  function tidyTracker() {
    const box = document.getElementById("tracker");
    const h4 = box?.querySelector("h4");
    if (!box || !h4 || h4.dataset.qt || !app.S.ev) return;
    h4.dataset.qt = "1";
    const core = new Map([...box.querySelectorAll<HTMLElement>(".tq[data-uid]")].map(b => [b.dataset.uid!, b]));
    const groups = trackerPlan(app.S.ev.views as QuestView[], app.S.save?.tracked ?? []);
    if (!groups.length) return;
    const now = Date.now();
    box.replaceChildren(h4);
    // Four lines, in the order of the types (the campaign first), without a heading per type.
    for (const g of groups) for (const v of g.items) box.append(core.get(v.quest.uid) ?? trackerLine(v, now));
  }

  const watch = (id: string, fn: () => void) => {
    const node = typeof document === "undefined" ? null : document.getElementById(id);
    if (!node) return;
    new MutationObserver(fn).observe(node, { childList: true, subtree: true });
  };
  watch("winBody", tidyJournal);
  watch("tracker", tidyTracker);
}

export const feature: Feature = { id: "quest-types", init };
