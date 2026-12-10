// What the elements of the Flows console share (docs/ui/COMPONENTS.md §20): the marks of a state (one drawing per
// state of alta.run/0.1, monochrome but a failure, which takes the theme's one red: the word beside it says the state,
// the mark is aria-hidden), the icon of who does a step, whether the server allows the actions, and a read-only code
// view with line numbers. Not an element: nothing here is registered.
import type { FlowsSource, FlowRunState, FlowShownStepState, StepBy } from "../../../ui-core/src/index";

const S = (body: string) => `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">${body}</svg>`;
const ON_INK = 'style="stroke:var(--aui-color-canvas)"';
/** One drawing per state: filled = done, a turning arc = running, "?" = waits for a person, a cross = failed, a bar =
 *  cancelled, dashed = not started, a slash = skipped, a small square = stopped (running or asking when its run ended). */
export const MARKS: Record<FlowRunState | FlowShownStepState, string> = {
  done: S(`<circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M4.8 8.3l2.1 2.1 4.3-4.6" fill="none" stroke-width="1.7" ${ON_INK}/>`),
  running: S('<circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".25"/><path data-spin d="M8 1.8a6.2 6.2 0 0 1 6.2 6.2" fill="none" stroke="currentColor" stroke-width="1.5"/>'),
  asking: S('<circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6.3 6.3a1.8 1.8 0 1 1 2.5 1.6c-.6.3-.8.7-.8 1.3v.3" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="11.4" r=".85" fill="currentColor"/>'),
  failed: S(`<circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" fill="none" stroke-width="1.7" ${ON_INK}/>`),
  cancelled: S('<circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5 8h6" stroke="currentColor" stroke-width="1.5"/>'),
  waiting: S('<circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="2.2 2"/>'),
  stopped: S('<circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="5.6" y="5.6" width="4.8" height="4.8" fill="currentColor"/>'),
  skipped: S('<circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M4.6 11.4l6.8-6.8" stroke="currentColor" stroke-width="1.3"/>'),
};
/** Who does a step: an agent (a spark), a script (code), a person; the start (what is given). */
export const BY_ICONS: Record<StepBy | "start", string> = {
  agent: S('<path d="M8 1.6l1.5 4.9 4.9 1.5-4.9 1.5L8 14.4l-1.5-4.9L1.6 8l4.9-1.5z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>'),
  script: S('<path d="M5.4 4.6L2 8l3.4 3.4M10.6 4.6L14 8l-3.4 3.4M9.1 3l-2.2 10" fill="none" stroke="currentColor" stroke-width="1.3"/>'),
  human: S('<circle cx="8" cy="5.4" r="2.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2.9 14.2c.5-3 2.5-4.6 5.1-4.6s4.6 1.6 5.1 4.6" fill="none" stroke="currentColor" stroke-width="1.3"/>'),
  start: S('<path d="M3.8 1.6h5.6l2.8 2.8v10H3.8z" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M9.4 1.6v2.8h2.8M5.8 8h4.4M5.8 10.6h4.4" fill="none" stroke="currentColor" stroke-width="1.2"/>'),
};

/** Writes a drawing into a node once per change (the node keeps `data-state`). */
export function paint(n: HTMLElement, svg: string, state: string) {
  if (n.dataset.drawn !== state) { n.innerHTML = svg; n.dataset.drawn = state; }
}

const can = new WeakMap<FlowsSource, Promise<boolean>>();
/** Whether the server allows the actions (`can.write` of GET /api/flows), read once per source. */
export function canWrite(source: FlowsSource): Promise<boolean> {
  let p = can.get(source);
  if (!p) { p = source.index().then(i => i.can.write, () => false); can.set(source, p); }
  return p;
}
/** Forgets what a source said (after an action, a page may read it again). */
export const forgetCan = (source: FlowsSource) => can.delete(source);

/** The engine's words: its title from the index, else its id with a capital. */
export const engineTitle = (id: string | undefined, engines: { id: string; title: { en: string; fr?: string } }[] | undefined, lang: string) => {
  if (!id) return "";
  const e = engines?.find(x => x.id === id);
  if (e) return (lang.startsWith("fr") ? e.title.fr : undefined) ?? e.title.en;
  return id[0].toUpperCase() + id.slice(1);
};

/** A file's size in words ("12 KB"). */
export const sizeWords = (n: number, lang: string) => {
  const u = lang.startsWith("fr") ? ["o", "Ko", "Mo", "Go"] : ["B", "KB", "MB", "GB"];
  let i = 0, x = n;
  while (x >= 1024 && i < u.length - 1) { x /= 1024; i++; }
  return `${i ? x.toFixed(x < 10 ? 1 : 0) : x} ${u[i]}`;
};

/** A read-only code view: one row per line, its number aside (not selectable), the text as it is. */
export function fillCode(pre: HTMLElement, text: string) {
  if (pre.dataset.text === text) return;
  pre.dataset.text = text;
  pre.textContent = "";
  const lines = text.replace(/\n$/, "").split("\n");
  for (const [i, line] of lines.entries()) {
    const row = document.createElement("span");
    row.dataset.part = "code-line";
    const num = document.createElement("span");
    num.dataset.part = "code-num";
    num.setAttribute("aria-hidden", "true");
    num.textContent = String(i + 1);
    const t = document.createElement("span");
    t.dataset.part = "code-text";
    t.textContent = line || " ";
    row.append(num, t);
    pre.append(row);
  }
}
