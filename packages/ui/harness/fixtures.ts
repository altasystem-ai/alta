// What the harness can mount: one fixture per component (`?c=`), and whole pages (`?page=`).
export interface Params {
  c: string; state: string; page: string;
  theme: "galaxy" | "alta"; scheme: "light" | "dark"; lang: "en" | "fr"; motion: "on" | "off"; universe: string;
  q: URLSearchParams;
}
export type Mount = (provider: HTMLElement, p: Params) => void | Promise<void>;
import { h } from "./dom";
import { SECTIONS, liveStep, secretStep, type Section } from "./kitchen";
import { signinLive } from "./signin";
import { wholeQuest } from "./whole";
import { railPage } from "./rail";
import { panelPage } from "./panel";
import { WAKE_DONE, journeyEl } from "./journey";
import { connectionsPage, systemPage } from "./system";
import { flowsPage } from "./flows";
export { h };

/** The stage the components sit on: the theme's page colour, generous padding. */
export function stage(provider: HTMLElement, cls = ""): HTMLElement {
  const s = h("div", { class: `hStage ${cls}`.trim() });
  provider.append(s);
  return s;
}

/** One section of the kitchen: its title, its lead, its cells (all, or the one named by `state`). */
function section(sec: Section, p: Params, only?: string): HTMLElement {
  const cells = sec.cells(p).filter(c => !only || c.label === only);
  const grid = h("div", { class: "hGrid" });
  for (const c of cells) {
    const cell = h("div", { class: `hCell${c.wide ? " hWide" : ""}`, "data-cell": c.label });
    cell.append(h("div", { class: "hLabel" }, c.label), h("div", { class: "hPanel" }, c.make(p)));
    grid.append(cell);
  }
  const out = h("section", { class: "hSec", "data-section": sec.name });
  out.append(h("header", { class: "hSecHead" }, h("h2", { class: "hSecTitle" }, sec.name), h("code", { class: "hTag" }, `<${sec.tag}>`), h("p", { class: "hSecLead" }, p.lang === "fr" ? sec.lead[1] : sec.lead[0])), grid);
  return out;
}

export const FIXTURES: Record<string, Mount> = {
  provider(provider) {
    stage(provider).append(h("p", { "data-test": "inside" }, "Inside the provider."));
  },
  /** A step with a secret argument, played live. */
  "secret-step"(provider, p) {
    stage(provider).append(h("div", { class: "hOne hPanel hRoomy" }, secretStep(p)));
  },
  /** A sign-in played live: ?c=signin-live&scenario=signin-link|signin-link-wrong|signin-page|signin-device|signin-email|signin-secret|signin-tool|signin-expire (&slow=<ms>: the plan answers late) */
  "signin-live"(provider, p) {
    stage(provider).append(h("div", { class: "hOne hPanel hRoomy" }, signinLive(p)));
  },
  /** "Wake your Daemon" played whole, live: ?c=quest (the keyboard scenario of the specs). */
  quest(provider, p) {
    stage(provider).append(wholeQuest(p));
  },
  /** A guide's journey outside the game, played live: ?c=journey-live (&register=impersonal&words=neutral; &fail: no server; &line=plain; &already: its first steps proven before it opens). */
  "journey-live"(provider, p) {
    if (p.q.get("register")) provider.setAttribute("register", p.q.get("register")!);
    if (p.q.get("words")) provider.setAttribute("words", p.q.get("words")!);
    stage(provider).append(h("div", { class: "hOne hPanel hRoomy" }, journeyEl(p, { play: true, fail: p.q.has("fail"), ...(p.q.has("already") ? { proven: WAKE_DONE } : {}), ...(p.q.get("line") === "plain" ? { line: "plain" as const } : {}) })));
  },
  /** A step played live: ?c=step&scenario=ok|fail|... */
  step(provider, p) {
    stage(provider).append(h("div", { class: "hOne hPanel hRoomy" }, liveStep(p)));
  },
  ...Object.fromEntries(SECTIONS.map(sec => [sec.name, (provider: HTMLElement, p: Params) => {
    stage(provider).append(section(sec, p, p.state || undefined));
  }])),
};

const TOKENS = {
  colors: ["ink", "ink-soft", "muted", "canvas", "surface", "surface-2", "line", "line-strong", "accent", "accent-ink", "ok", "warn", "bad", "focus"],
  conditions: ["unknown", "unsupported", "blocked", "needs-input", "planned", "running", "ready", "drifted", "repairing", "failed"],
  type: [["2xl", "light", "display"], ["xl", "light", "display"], ["lg", "normal", "body"], ["md", "normal", "body"], ["sm", "normal", "body"], ["xs", "medium", "body"]],
  radii: ["none", "sm", "md", "lg", "pill"],
};

export const PAGES: Record<string, Mount> = {
  /** Every component in its main states: the page the owner reviews. `&only=<component>` keeps one section. */
  kitchen(provider, p) {
    const s = stage(provider, "hKitchen");
    const only = p.q.get("only");
    if (!only) s.append(
      h("p", { class: "hEyebrow" }, "Alta UI · alta.chart/0.1"),
      h("h1", { class: "hTitle" }, p.lang === "fr" ? "Les composants" : "The components"),
      h("p", { class: "hSub" }, p.lang === "fr" ? "Chaque composant dans ses états principaux, avec le client factice : aucun serveur, aucune écriture." : "Every component in its main states, with the fake client: no server, nothing written."),
    );
    for (const sec of SECTIONS) if (!only || sec.name === only) s.append(section(sec, p));
  },
  /** The approved rail mock, rebuilt from the components (the owner's review page). */
  rail: railPage,
  /** The panel on demand: the guide talks, the panel opens when a step needs the person. */
  panel: panelPage,
  /** The System view (provisional): tabs, groups, the one drawer. &tab, &open=<key>, &fail, &empty, &slow, &register. */
  system: systemPage,
  /** The connections of the demo machine (provisional): &kind=channel|source|account, &todo, &fail, &unread, &slow. */
  connections: connectionsPage,
  /** The Flows console: &view=list|flow|graph|run|start, &flow, &run, &step, &item, &readonly, &empty, &fail, &slow. */
  flows: flowsPage,
  /** Swatches, the type scale, radii and the motion patterns, played on demand. */
  tokens(provider, p) {
    const s = stage(provider);
    s.dataset.aui = "tokens";
    const swatch = (name: string, v: string) => h("div", { class: "tSwatch" }, Object.assign(h("i"), { style: `background: var(${v})` }), name, h("code", {}, v));
    s.append(
      h("h1", { class: "hTitle" }, `Tokens · ${p.theme}${p.theme === "alta" ? ` · ${p.scheme}` : ""}`),
      h("p", { class: "hSub" }, "Every value a component reads. A theme or a page changes these, and nothing else."),
      h("h2", { class: "hLabel hSection" }, "Colours"),
      h("div", { class: "tSwatches" }, ...TOKENS.colors.map(c => swatch(c, `--aui-color-${c}`))),
      h("h2", { class: "hLabel hSection" }, "Conditions"),
      h("div", { class: "tSwatches" }, ...TOKENS.conditions.map(c => swatch(c, `--aui-condition-${c}`))),
      h("h2", { class: "hLabel hSection" }, "Type"),
      h("div", { class: "tType" }, ...TOKENS.type.map(([size, weight, font]) => h("div", {},
        h("code", {}, `text-${size}`),
        Object.assign(h("span", {}, p.lang === "fr" ? "Réveille ton agent, pas à pas." : "Wake your agent, one step at a time."), { style: `font: var(--aui-weight-${weight}) var(--aui-text-${size})/1.25 var(--aui-font-${font})` })))),
      h("div", { class: "tType" }, h("div", {}, h("code", {}, "voice"), Object.assign(h("span", {}, p.lang === "fr" ? "D'abord, je prépare cette machine." : "First, I get this machine ready."), { style: "font: 400 20px/30px var(--aui-font-voice)" }))),
      h("h2", { class: "hLabel hSection" }, "Radii"),
      h("div", { class: "tRadii" }, ...TOKENS.radii.map(r => h("div", {}, Object.assign(h("i"), { style: `border-radius: var(--aui-radius-${r})` }), r))),
      h("h2", { class: "hLabel hSection" }, "Motion"),
    );
    const boxes = ["enter", "pulse", "mark"].map(name => h("div", { class: "box", "data-motion-demo": name }, name));
    const play = h("button", { "data-variant": "quiet", type: "button" }, "Play");
    play.addEventListener("click", () => {
      for (const b of boxes) {
        b.removeAttribute("data-enter"); b.removeAttribute("data-pulse");
        void b.offsetWidth;
        if (b.dataset.motionDemo === "enter" || b.dataset.motionDemo === "mark") b.setAttribute("data-enter", "");
        else b.setAttribute("data-pulse", "");
      }
    });
    s.append(h("div", { class: "tMotion" }, play, ...boxes), h("div", { "data-aui": "tokens-actions", class: "tMotion", style: "margin-top: 40px" },
      h("button", { "data-variant": "primary", type: "button" }, p.lang === "fr" ? "Installer" : "Install"),
      h("button", { "data-variant": "quiet", type: "button" }, p.lang === "fr" ? "Pas maintenant" : "Not now"),
      h("button", { "data-variant": "link", type: "button" }, p.lang === "fr" ? "Détails" : "Details"),
      h("span", { "data-chip": "" }, "1 GB"), h("span", { "data-eyebrow": "" }, p.lang === "fr" ? "Quête" : "Quest")));
  },
};
