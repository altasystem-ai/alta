// The Flows graph: the UI library's layout (flowGraph) mapped to React Flow's nodes and edges, every node at the place
// the library gave, every edge kept, and no edge drawn through a node (the two example flows, with and without a run).
import { describe, expect, it } from "vitest";
import { flowGraph, START_NODE, type FlowGraph, type GraphNode } from "@altasystem/ui-core";
import { DEMO_FLOWS, flowsDemo } from "@altasystem/ui-core/testing";
import { firstViewport, toFlowEdges, toFlowNodes, type FlowEdge } from "../src/flows/graph";

type P = [number, number];
/** The points an edge passes through: its corners, or along its curve. */
function along(e: FlowEdge): P[] {
  const pts = e.data!.points;
  if (e.data!.kind === "forward" && pts.length === 2 && /C/.test(e.data!.path)) {
    const [[sx, sy], [tx, ty]] = pts, my = sy + (ty - sy) / 2;
    return Array.from({ length: 41 }, (_, i) => {
      const t = i / 40, u = 1 - t;
      return [u * u * u * sx + 3 * u * u * t * sx + 3 * u * t * t * tx + t * t * t * tx, u * u * u * sy + 3 * u * u * t * my + 3 * u * t * t * my + t * t * t * ty] as P;
    });
  }
  // A polyline: each segment cut in small steps.
  return pts.slice(1).flatMap((b, i) => {
    const a = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
    return Array.from({ length: n + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n] as P);
  });
}
const inside = (p: P, n: GraphNode) => p[0] > n.x + 1 && p[0] < n.x + n.w - 1 && p[1] > n.y + 1 && p[1] < n.y + n.h - 1;

function noEdgeThroughANode(g: FlowGraph) {
  for (const e of toFlowEdges(g)) {
    const others = g.nodes.filter(n => n.id !== e.source && n.id !== e.target);
    for (const p of along(e)) for (const n of others) expect(inside(p, n), `${e.id} goes through ${n.id} at ${p}`).toBe(false);
    // It leaves its own nodes and does not cross them either (it starts on their border).
    for (const p of along(e).slice(1, -1)) for (const id of [e.source, e.target]) expect(inside(p, g.nodes.find(n => n.id === id)!), `${e.id} crosses its own ${id}`).toBe(false);
  }
}

describe("the graph of a flow, for React Flow", () => {
  it("one fixed node per step and the start, at the library's places", () => {
    for (const flow of DEMO_FLOWS) {
      const g = flowGraph(flow);
      const nodes = toFlowNodes(g, { selected: "avatar" });
      expect(nodes.map(n => n.id)).toEqual([START_NODE, ...g.nodes.filter(n => !n.start).map(n => n.id)].sort((a, b) => g.nodes.findIndex(n => n.id === a) - g.nodes.findIndex(n => n.id === b)));
      expect(nodes).toHaveLength(flow.steps.length + 1);
      for (const n of nodes) {
        const m = g.nodes.find(x => x.id === n.id)!;
        expect(n).toMatchObject({ type: "step", position: { x: m.x, y: m.y }, width: m.w, height: m.h, draggable: false, connectable: false });
        expect(n.data.node).toBe(m);
        expect(n.data.selected).toBe(n.id === "avatar");
        expect(n.data.withRun).toBe(false);
      }
    }
  });

  it("every edge of the model, forward ones solid, loop backs on their own handles with their rounds", () => {
    const flow = DEMO_FLOWS.find(f => f.id === "course-localization")!;
    const g = flowGraph(flow);
    const edges = toFlowEdges(g, { selected: "avatar" });
    expect(edges.map(e => e.id)).toEqual(g.edges.map(e => e.id));
    const backs = edges.filter(e => e.data!.kind === "back");
    expect(backs.length).toBeGreaterThan(0);
    for (const e of backs) {
      expect(e).toMatchObject({ sourceHandle: "back-out", targetHandle: "back-in", type: "flow" });
      expect(e.data!.max).toBeGreaterThan(0);
      expect(e.data!.label).toBeDefined();
      // On the left of the nodes it spans.
      const lane = Math.min(...e.data!.points.map(p => p[0]));
      const [lo, hi] = [g.nodes.find(n => n.id === e.target)!.layer, g.nodes.find(n => n.id === e.source)!.layer];
      expect(lane).toBeLessThan(Math.min(...g.nodes.filter(n => n.layer >= lo && n.layer <= hi).map(n => n.x)));
    }
    for (const e of edges.filter(x => x.data!.kind === "forward")) expect(e).toMatchObject({ sourceHandle: "out", targetHandle: "in" });
    expect(edges.filter(e => e.data!.lit).every(e => e.source === "avatar" || e.target === "avatar")).toBe(true);
    expect(edges.some(e => e.data!.lit)).toBe(true);
  });

  it("no edge goes through a node", () => {
    for (const flow of DEMO_FLOWS) noEdgeThroughANode(flowGraph(flow));
  });

  it("with a run: states, items, not started yet, and edges not passed yet drawn faint", async () => {
    const src = flowsDemo();
    for (const r of await src.runs()) {
      const d = await src.run(r.id);
      const g = flowGraph(d.flow, d.run);
      noEdgeThroughANode(g);
      const nodes = toFlowNodes(g, { withRun: true });
      expect(nodes.every(n => n.data.withRun && n.data.node.state)).toBe(true);
      const each = nodes.filter(n => n.data.node.each);
      // An input's values, one item each; the items of a list a step writes are known once it is written.
      for (const n of each) {
        const given = d.run.inputs[n.data.node.each!] as string[] | undefined;
        if (given) expect(n.data.node.items!.length).toBe(given.length);
        else expect(d.flow.steps.some(s => (s.writes ?? []).includes(n.data.node.each!))).toBe(true);
      }
      if (d.run.state === "running") {
        expect(nodes.some(n => n.data.node.idle)).toBe(true);
        expect(toFlowEdges(g).some(e => e.data!.idle)).toBe(true);
      }
    }
  });

  it("first look: the whole flow when it reads, else readable with the top in view, never wider than the canvas", () => {
    const g = flowGraph(DEMO_FLOWS[0]);
    const v = firstViewport(g, { width: 1000, height: 500 });
    expect(v.y).toBeGreaterThan(0);
    expect(v.zoom).toBe(0.75);
    expect(firstViewport(g, { width: 600, height: 500 }).zoom).toBeLessThan(0.75);
    expect(firstViewport(g, { width: 4000, height: 4000 }).zoom).toBe(1);
    const small = flowGraph(DEMO_FLOWS[1]);
    const s = firstViewport(small, { width: 1000, height: 900 });
    expect(s.zoom * small.height).toBeLessThanOrEqual(900);
  });
});
