// The "Tasks" tab (lot Q2): the tasks typed in the game (add, tick, remove) and the tasks of the owner's file, shown
// read only (the game never writes the file). Each task is a personal quest of the journal.

import type { TaskSource } from "../../../core/quests/sources";
import { personalUid } from "../../../core/quests/sources";
import type { App } from "../../app/registry";

const doneKey = (id: string) => `${personalUid(id)}/done`;
/** A new id for a typed task: "g-" and the time in base 36 (the save accepts [a-z0-9-], 40 characters). */
const newId = (taken: Set<string>) => {
  let n = Date.now(), id = `g-${n.toString(36)}`;
  while (taken.has(id)) id = `g-${(++n).toString(36)}`;
  return id;
};

export function renderTasks(app: App, body: HTMLElement, file: TaskSource | undefined) {
  const { el, button } = app.ui;
  const wrap = el("div", "col wide gen-tasks");
  wrap.append(el("h2", "", app.T("gen.tasks.tab")), el("p", "gloss", app.T("gen.tasks.gloss")));

  // ------------------------------------------------------------ typed in the game
  wrap.append(el("h3", "", app.T("gen.tasks.game")));
  const form = el("form", "gen-add");
  const input = el("input", "gen-input");
  input.type = "text"; input.maxLength = 200; input.placeholder = app.T("gen.tasks.placeholder"); input.setAttribute("aria-label", app.T("gen.tasks.placeholder"));
  const add = el("button", "btn primary small", app.T("gen.tasks.add"));
  add.type = "submit";
  form.append(input, add);
  form.onsubmit = ev => {
    ev.preventDefault();
    const title = input.value.replace(/\s+/g, " ").trim().slice(0, 200);
    if (!title) return;
    const tasks = app.S.save.tasks ?? [];
    const id = newId(new Set(tasks.map((t: { id: string }) => t.id)));
    app.S.save.tasks = [...tasks, { id, title, at: new Date().toISOString() }].slice(-200);
    app.save.persist();
    app.ui.toast(app.T("gen.tasks.added"));
    app.ui.refresh();
  };
  wrap.append(form);
  const typed = (app.S.save.tasks ?? []) as { id: string; title: string; done?: boolean }[];
  if (!typed.length) wrap.append(el("p", "gloss", app.T("gen.tasks.empty")));
  const list = el("ul", "gen-list");
  for (const t of typed) {
    const done = !!app.S.save.ticked?.[doneKey(t.id)];
    const li = el("li", `gen-task${done ? " done" : ""}`);
    li.dataset.task = t.id;
    const box = button(done ? "✓" : "", `gen-box${done ? " on" : ""}`, () => app.save.tick(doneKey(t.id), !done));
    box.setAttribute("aria-label", done ? app.T("gen.tasks.done") : app.T("gen.tasks.open"));
    const title = el("button", "gen-title", t.title);
    title.onclick = () => { app.S.win = { tab: "quests", uid: personalUid(t.id), branch: "_personal", picked: true }; app.ui.openWindow("quests"); };
    title.title = app.T("gen.tasks.quest");
    const rm = button(app.T("gen.tasks.remove"), "btn small gen-remove", () => {
      app.S.save.tasks = (app.S.save.tasks ?? []).filter((x: { id: string }) => x.id !== t.id);
      if (app.S.save.ticked) delete app.S.save.ticked[doneKey(t.id)];
      app.save.persist();
      app.ui.refresh();
    });
    li.append(box, title, rm);
    list.append(li);
  }
  wrap.append(list);

  // ------------------------------------------------------------ the owner's file, read only
  wrap.append(el("h3", "", app.T("gen.tasks.file")));
  const f = file as (TaskSource & { problem?: string }) | undefined;
  if (!f?.source) wrap.append(el("p", "gloss gen-nofile", app.T("gen.tasks.noFile")));
  else if (f.problem) wrap.append(el("div", "note", app.T("gen.tasks.problem", { source: f.source, problem: f.problem })));
  else {
    wrap.append(el("p", "gloss gen-source", app.T("gen.tasks.source", { source: f.source })));
    if (!f.tasks.length) wrap.append(el("p", "gloss", app.T("gen.tasks.empty")));
    const fl = el("ul", "gen-list");
    for (const t of f.tasks) {
      const li = el("li", `gen-task file${t.done ? " done" : ""}`);
      li.dataset.task = t.id;
      li.append(el("span", `gen-box ro${t.done ? " on" : ""}`, t.done ? "✓" : ""), el("span", "gen-title", t.title));
      fl.append(li);
    }
    wrap.append(fl);
  }
  body.append(wrap);
}
