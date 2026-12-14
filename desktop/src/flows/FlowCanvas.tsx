// A flow drawn with React Flow, in the alta look: the UI library's layout (flowGraph) mapped by ./graph.ts, one
// rectangle per step (radius 0, the icon of who does it, its title, who or its state, a mark "× <input>" when it runs
// once per item, with a run a chip per item and the state's mark, dashed grey when not started yet), forward edges,
// loop backs dashed with their label. Read only: nothing is dragged or connected; pan by scroll or drag, zoom with a
// pinch or the controls, fit the whole flow. Each step is a button (Tab reaches it, Enter opens it).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import {
  BaseEdge, Background, BackgroundVariant, Controls, EdgeLabelRenderer, Handle, Position, ReactFlow, ReactFlowProvider,
  useReactFlow, type EdgeProps, type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import { byWord, eachWords as eachWordsOf, itemLabel, stateWord, t, textIn, type Flow, type FlowGraph } from "@altasystem/ui-core";
// The library's marks and icons: the same drawings as its lists and panel.
import { BY_ICONS, MARKS } from "@altasystem/ui";
import { tr, type Lang } from "../i18n/strings";
import { firstViewport, toFlowEdges, toFlowNodes, type FlowEdge, type StepNode } from "./graph";

interface Ctx { lang: Lang; flow: Flow; open(id: string): void }
const GraphCtx = createContext<Ctx | null>(null);

function StepNodeView({ data }: NodeProps<StepNode>) {
  const { lang, flow, open } = useContext(GraphCtx)!;
  const n = data.node;
  const title = textIn(n.title, lang);
  const sub = n.start ? byWord("start", lang) : data.withRun && n.state ? stateWord(n.state, lang) : byWord(n.by, lang);
  const eachWords = eachWordsOf(flow, n.each, lang);
  const listed = !!n.each && !flow.inputs[n.each];   // items of a list a step wrote: numbered, their words in the title
  const label = [title, sub, eachWords && t("flows.fact.eachValue", { input: eachWords }, lang)].filter(Boolean).join(" · ");
  return (
    <>
      <Handle type="target" id="in" position={Position.Top} isConnectable={false} />
      <Handle type="target" id="back-in" position={Position.Left} isConnectable={false} />
      <button
        type="button" className="fl-node" aria-label={label} aria-pressed={data.selected}
        data-by={n.by} data-each={n.each ? "" : undefined} data-state={data.withRun ? n.state : undefined} data-idle={n.idle ? "" : undefined} data-selected={data.selected ? "" : undefined}
        onClick={() => open(n.id)}
      >
        <span className="fl-node-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: BY_ICONS[n.by] }} />
        <span className="fl-node-words">
          <span className="fl-node-title">{title}</span>
          <span className="fl-node-sub">{sub}</span>
        </span>
        {eachWords && <span className="fl-node-each" aria-hidden="true" title={t("flows.fact.eachValue", { input: eachWords }, lang)}>× {eachWords}</span>}
        {data.withRun && n.state && <span className="fl-node-mark" data-state={n.state} aria-hidden="true" dangerouslySetInnerHTML={{ __html: MARKS[n.state] }} />}
        {!!n.items?.length && (
          <span className="fl-node-items" aria-hidden="true">
            {n.items.map((i, at) => (
              <span key={i.key} className="fl-chip" data-state={i.state} title={`${i.title ?? itemLabel(flow, { each: n.each }, i.item, lang)} · ${stateWord(i.state, lang)}`}>{listed ? at + 1 : i.item.toUpperCase()}</span>
            ))}
          </span>
        )}
      </button>
      <Handle type="source" id="out" position={Position.Bottom} isConnectable={false} />
      <Handle type="source" id="back-out" position={Position.Left} isConnectable={false} />
    </>
  );
}

function FlowEdgeView({ id, data }: EdgeProps<FlowEdge>) {
  const { lang } = useContext(GraphCtx)!;
  const d = data!;
  const cls = ["fl-edge", d.kind === "back" ? "fl-edge-back" : "", d.idle ? "fl-edge-idle" : "", d.lit ? "fl-edge-lit" : ""].filter(Boolean).join(" ");
  return (
    <>
      <BaseEdge id={id} path={d.path} className={cls} markerEnd={`url(#${d.lit ? "fl-arrow-lit" : "fl-arrow"})`} interactionWidth={0} />
      {d.label && (
        <EdgeLabelRenderer>
          <div className={`fl-edge-label${d.lit ? " fl-edge-label-lit" : ""}`} data-anchor={d.label.anchor}
            style={{ transform: `translate(${d.label.anchor === "end" ? "-100%" : "0"}, -50%) translate(${d.label.x}px, ${d.label.y}px)` }}>
            {tr(lang, "flows.graph.back", { max: d.max ?? 3 })}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const nodeTypes = { step: StepNodeView };
const edgeTypes = { flow: FlowEdgeView };

/** Keeps the step open in view (it may be off screen, or the panel may have taken the room), and the graph's middle
 *  where it was when the canvas changes width. */
function KeepInView({ graph, selected, box }: { graph: FlowGraph; selected?: string; box: React.RefObject<HTMLDivElement | null> }) {
  const rf = useReactFlow();
  const want = useRef(selected);
  want.current = selected;
  const show = useCallback(() => {
    const n = graph.nodes.find(x => x.id === want.current);
    const b = box.current?.getBoundingClientRect();
    if (!n || !b) return;
    const { x, y, zoom } = rf.getViewport();
    const left = n.x * zoom + x, top = n.y * zoom + y, m = 24;
    if (left >= m && top >= m && left + n.w * zoom <= b.width - m && top + n.h * zoom <= b.height - m) return;
    void rf.setCenter(n.x + n.w / 2, n.y + n.h / 2, { zoom, duration: 250 });
  }, [graph, rf, box]);
  useEffect(() => { if (selected) show(); }, [selected, show]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let width = el.getBoundingClientRect().width;
    const ro = new ResizeObserver(() => {
      const w = el.getBoundingClientRect().width;
      if (w === width) return;
      const v = rf.getViewport();
      void rf.setViewport({ ...v, x: v.x + (w - width) / 2 });
      width = w;
      show();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [rf, box, show]);
  return null;
}

export function FlowCanvas({ graph, flow, lang, selected, withRun, open, label }: {
  graph: FlowGraph; flow: Flow; lang: Lang; selected?: string; withRun?: boolean; open(id: string): void; label: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const nodes = useMemo(() => toFlowNodes(graph, { selected, withRun }), [graph, selected, withRun]);
  const edges = useMemo(() => toFlowEdges(graph, { selected }), [graph, selected]);
  const ctx = useMemo(() => ({ lang, flow, open }), [lang, flow, open]);
  const aria = useMemo(() => ({
    "controls.ariaLabel": tr(lang, "flows.graph.controls"),
    "controls.zoomIn.ariaLabel": tr(lang, "flows.graph.zoomIn"),
    "controls.zoomOut.ariaLabel": tr(lang, "flows.graph.zoomOut"),
    "controls.fitView.ariaLabel": tr(lang, "flows.graph.fit"),
  }), [lang]);
  return (
    <div className="fl-canvas" ref={box} role="group" aria-label={label}>
      <svg className="fl-defs" aria-hidden="true" width="0" height="0">
        <defs>
          <marker id="fl-arrow" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L8 4L0 8z" style={{ fill: "var(--aui-color-line-strong)" }} />
          </marker>
          <marker id="fl-arrow-lit" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L8 4L0 8z" style={{ fill: "var(--aui-color-ink)" }} />
          </marker>
        </defs>
      </svg>
      <GraphCtx.Provider value={ctx}>
        <ReactFlowProvider>
          <ReactFlow
            nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
            nodesDraggable={false} nodesConnectable={false} elementsSelectable={false} nodesFocusable={false} edgesFocusable={false}
            panOnScroll zoomOnScroll={false} zoomOnPinch zoomOnDoubleClick={false} panOnDrag minZoom={0.3} maxZoom={1.5}
            onInit={rf => { const b = box.current?.getBoundingClientRect(); if (b) void rf.setViewport(firstViewport(graph, b)); }}
            ariaLabelConfig={aria} deleteKeyCode={null} selectionKeyCode={null} multiSelectionKeyCode={null}
          >
            <KeepInView graph={graph} selected={selected} box={box} />
            <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="var(--aui-color-line)" />
            <Controls showInteractive={false} position="bottom-left" fitViewOptions={{ padding: 0.08 }} />
          </ReactFlow>
        </ReactFlowProvider>
      </GraphCtx.Provider>
    </div>
  );
}
