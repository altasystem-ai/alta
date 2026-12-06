// Small DOM helpers shared by every part of the interface: nodes, buttons, bars, toasts and the tooltip.

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", txt?: string) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (txt !== undefined) n.textContent = txt;
  return n;
}

export const button = (label: string, cls: string, fn: (b: HTMLButtonElement) => void, disabled = false) => {
  const b = el("button", cls, label); b.onclick = () => fn(b); b.disabled = disabled; return b;
};

export function bar(frac: number, cls = "bar") {
  const b = el("div", cls), i = el("i");
  i.style.width = `${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%`;
  b.append(i);
  return b;
}

/**
 * Where a celebration goes while the guide's card is open: just above its top edge, never over the narrator's line
 * (null when no guide card is shown).
 */
export function aboveGuide(room = 40): number | null {
  const card = document.querySelector<HTMLElement>("#guide:not([hidden]) .gCard");
  if (!card) return null;
  return Math.max(8, card.getBoundingClientRect().top - room);
}

export function toast(msg: string) {
  const n = el("div", "toast", msg);
  const box = $("toasts"), top = aboveGuide();
  box.style.top = top === null ? "" : `${top}px`;
  box.append(n);
  setTimeout(() => n.remove(), 2700);
}

export function showTip(x: number, y: number, title: string, line: string, sub = "") {
  const tip = $("tooltip");
  tip.replaceChildren(el("b", "", title), document.createTextNode(line));
  if (sub) tip.append(el("small", "", sub));
  tip.hidden = false;
  tip.style.left = `${Math.min(x + 16, innerWidth - 300)}px`;
  tip.style.top = `${Math.min(y + 16, innerHeight - 100)}px`;
}
export function hideTip() { $("tooltip").hidden = true; }

/** True while the owner types in a field: world keys stay quiet. */
export const typing = () => { const a = document.activeElement; return !!a && (a.tagName === "INPUT" || a.tagName === "SELECT" || a.tagName === "TEXTAREA"); };
export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
