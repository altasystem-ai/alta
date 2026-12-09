// ?page=flows: the Flows console, composed as a page would compose it, over the demo source of ui-core (the two
// example flows, runs made by the core's rules). Nothing talks to a server. Words that address nobody, neutral words.
//   &view=list | flow | graph | run | start      the screen (default list)
//   &flow=<id>  &run=<id>  &step=<id>  &item=<id>  what is open
//   &readonly | &empty | &fail | &slow           the server without --allow-flows; no flow; no answer; loading 1.5 s
//
// The graph here is the harness's own drawing of flowGraph() (boxes at the suggested places, edges as lines): the
// library ships the model, an app draws it with its graph library (React Flow). It shows that the model reads well.
import { flowGraph, byWord, stateWord, textIn, type FlowGraph, type FlowsSource, type GraphNode, type Flow, type FlowRun } from "../../ui-core/src/index";
import { flowsDemo } from "../../ui-core/src/testing/fake-client";
import { BY_ICONS, MARKS } from "../src/elements/flows-common";
import type { Params } from "./fixtures";
import { h } from "./dom";

type El = HTMLElement & { source?: FlowsSource; [k: string]: unknown };

export function flowsPage(provider: HTMLElement, p: Params) {
  provider.setAttribute("register", p.q.get("register") ?? "impersonal");
  provider.setAttribute("words", p.q.get("words") ?? "neutral");
  const src = flowsDemo({ readonly: p.q.has("readonly"), empty: p.q.has("empty"), fail: p.q.has("fail"), delay: p.q.has("slow") ? 1500 : 0 });
  const stage = h("div", { class: "hStage hFlows" });
  provider.append(stage);
  const said = h("p", { class: "hFlowsSaid", role: "status", "data-test": "said" });
  const say = (e: Event) => { said.textContent = `${e.type} ${JSON.stringify((e as CustomEvent).detail)}`; };
  for (const ev of ["alta-flow-open", "alta-run-open", "alta-flow-start", "alta-flows-home", "alta-flow-answer", "alta-flow-step-close", "alta-flow-start-cancel", "alta-run-update"]) stage.addEventListener(ev, say);
  const view = p.q.get("view") ?? "list";
  const flow = p.q.get("flow") ?? "course-localization";
  const fr = p.lang === "fr";
  const mk = (tag: string, attrs: Record<string, string> = {}) => { const e = h(tag, attrs) as El; e.source = src; return e; };
  const tabs = (on: "runs" | "graph", runs?: number) => h("div", { class: "hTabs", role: "tablist" },
    h("span", { class: "hTab", role: "tab", "aria-selected": String(on === "runs") }, fr ? "Runs" : "Runs", runs !== undefined ? h("span", { class: "hTabN" }, ` ${runs}`) : ""),
    h("span", { class: "hTab", role: "tab", "aria-selected": String(on === "graph") }, fr ? "Schéma" : "Graph"));

  if (view === "list") {
    stage.append(h("div", { class: "hFlowsMain" }, mk("alta-flow-list")), said);
    return;
  }
  if (view === "flow") {
    stage.append(h("div", { class: "hFlowsMain" }, mk("alta-flow-header", { flow }), tabs("runs", 5), mk("alta-run-list", { flow })), said);
    return;
  }
  if (view === "start") {
    stage.append(h("div", { class: "hFlowsMain hNarrow" }, mk("alta-flow-start", { flow })), said);
    return;
  }
  if (view === "graph") {
    const step = mk("alta-flow-step", { flow, step: p.q.get("step") ?? "avatar" });
    const canvas = h("div", { class: "hGraph" });
    void src.flow(flow).then(d => drawGraph(canvas, flowGraph(d.flow), d.flow, undefined, p.lang, id => step.setAttribute("step", id), p.q.get("step") ?? "avatar"));
    stage.append(h("div", { class: "hFlowsSplit" }, h("div", { class: "hFlowsMain" }, mk("alta-flow-header", { flow }), tabs("graph", 5), canvas), step), said);
    return;
  }
  // view=run: the header, the page's switch, the graph with the run, the step panel on an instance.
  const run = p.q.get("run") ?? "rn-cours-incendie-0412";
  const header = mk("alta-run-header", { run });
  const step = mk("alta-flow-step", { run, step: p.q.get("step") ?? "avatar", ...(p.q.get("item") ? { item: p.q.get("item")! } : {}) });
  const canvas = h("div", { class: "hGraph" });
  const sw = h("div", { class: "hSwitch" }, h("span", { "aria-pressed": "false" }, fr ? "Essais (moteur)" : "Attempts (engine)"), h("span", { "aria-pressed": "true" }, fr ? "Schéma" : "Graph"));
  header.addEventListener("alta-run-update", () => {
    const d = (header as unknown as { detail: { flow: Flow; run: FlowRun } }).detail;
    (step as unknown as { runDetail: unknown }).runDetail = (header as unknown as { detail: unknown }).detail;
    drawGraph(canvas, flowGraph(d.flow, d.run), d.flow, d.run, p.lang, id => step.setAttribute("step", id), step.getAttribute("step") ?? "");
  });
  stage.append(h("div", { class: "hFlowsSplit" }, h("div", { class: "hFlowsMain" }, header, sw, canvas), step), said);
}

/** The harness's drawing of a FlowGraph: boxes at the suggested places, forward edges as elbows, loop backs dashed on the left. */
function drawGraph(box: HTMLElement, g: FlowGraph, flow: Flow, run: FlowRun | undefined, lang: string, open: (id: string) => void, selected: string) {
  const lane = 14, left = 24 + (Math.max(0, ...g.edges.filter(e => e.kind === "back").map(e => e.lane ?? 0)) + 1) * lane;
  const W = g.width + left + 40, H = g.height + 24;
  const at = new Map(g.nodes.map(n => [n.id, n]));
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", String(W)); svg.setAttribute("height", String(H)); svg.setAttribute("class", "hGraphLines");
  const defs = document.createElementNS(ns, "defs");
  defs.innerHTML = '<marker id="hArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" fill="currentColor"/></marker>';
  svg.append(defs);
  const X = (n: GraphNode) => n.x + left, Y = (n: GraphNode) => n.y + 12;
  for (const e of g.edges) {
    const a = at.get(e.from)!, b = at.get(e.to)!;
    const path = document.createElementNS(ns, "path");
    let d: string;
    if (e.kind === "back") {
      const lx = left - 12 - (e.lane ?? 0) * lane, sy = Y(a) + a.h / 2, ty = Y(b) + b.h / 2 + ((e.lane ?? 0) % 2 ? 6 : -6);
      const minX = Math.min(...g.nodes.filter(n => n.layer >= b.layer && n.layer <= a.layer).map(n => X(n)));
      const x = Math.min(lx, minX - 12 - (e.lane ?? 0) * lane);
      d = `M${X(a)} ${sy}H${x}V${ty}H${X(b) - 2}`;
      path.setAttribute("stroke-dasharray", "4 3");
      const label = document.createElementNS(ns, "text");
      label.setAttribute("x", String(X(a) - 6)); label.setAttribute("y", String(sy - 5)); label.setAttribute("text-anchor", "end"); label.setAttribute("class", "hGraphLabel");
      label.textContent = lang === "fr" ? `si non · ${e.max} max` : `if no · ${e.max} max`;
      svg.append(label);
    } else {
      const sx = X(a) + a.w / 2, sy = Y(a) + a.h, tx = X(b) + b.w / 2, ty = Y(b);
      if (e.long) {
        const lx = Math.max(...g.nodes.filter(n => n.layer > a.layer && n.layer < b.layer).map(n => X(n) + n.w), sx) + 20;
        const ok = !g.nodes.some(n => n.layer > a.layer && n.layer < b.layer && X(n) - 10 < sx && sx < X(n) + n.w + 10);
        d = ok ? `M${sx} ${sy}V${ty - 14}H${tx}V${ty - 2}` : `M${sx} ${sy}V${sy + 14}H${lx}V${ty - 14}H${tx}V${ty - 2}`;
      } else {
        const my = sy + (ty - sy) / 2;
        d = `M${sx} ${sy}C${sx} ${my} ${tx} ${my} ${tx} ${ty - 2}`;
      }
    }
    path.setAttribute("d", d);
    path.setAttribute("fill", "none");
    path.setAttribute("marker-end", "url(#hArrow)");
    path.setAttribute("class", `hEdge${e.passed === false ? " hEdgeIdle" : ""}`);
    svg.append(path);
  }
  const nodes = g.nodes.map(n => {
    const b = h("button", { class: "hNode", type: "button", "data-state": n.state ?? "", ...(n.idle ? { "data-idle": "" } : {}), ...(n.id === selected ? { "data-selected": "" } : {}),
      style: `left:${X(n)}px;top:${Y(n)}px;width:${n.w}px;height:${n.h}px` });
    const icon = h("span", { class: "hNodeIcon", "aria-hidden": "true" }); icon.innerHTML = BY_ICONS[n.by];
    const sub = n.start ? byWord("start", lang) : run && n.state ? stateWord(n.state, lang) : byWord(n.by, lang);
    const words = h("span", { class: "hNodeWords" }, h("span", { class: "hNodeTitle" }, n.start ? (lang === "fr" ? "Départ" : "Start") : textIn(n.title, lang)), h("span", { class: "hNodeSub" }, sub));
    b.append(icon, words);
    if (n.items?.length) b.append(h("span", { class: "hNodeItems" }, ...n.items.map(i => h("span", { class: "hChip", "data-state": i.state, title: i.item }, i.item.toUpperCase()))));
    if (run && n.state) { const m = h("span", { class: "hNodeMark", "data-state": n.state, "aria-hidden": "true" }); m.innerHTML = MARKS[n.state]; b.append(m); }
    b.addEventListener("click", () => { box.querySelectorAll("[data-selected]").forEach(x => x.removeAttribute("data-selected")); b.setAttribute("data-selected", ""); open(n.id); });
    return b;
  });
  void flow;
  const inner = h("div", { class: "hGraphInner", style: `width:${W}px;height:${H}px` });
  inner.append(svg, ...nodes);
  box.replaceChildren(inner);
}
