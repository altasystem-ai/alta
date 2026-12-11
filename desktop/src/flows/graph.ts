// A flow's graph for React Flow: the UI library lays the flow out (`flowGraph(flow, run?)` of @altasystem/ui-core:
// rows by the longest path over `after`, places, forward and loop-back edges, the run's states); here, only the
// mapping to React Flow's nodes and edges, and the path of each edge, so that no edge goes through a node:
//
//   - an edge between two rows next to each other: a curve from the bottom of one to the top of the other;
//   - a forward edge over more than one row: straight down when nothing is in the way, else along a lane on the right
//     of the rows it passes, in the gaps between the rows to get there and back;
//   - a loop back (a review's "no"): dashed, along a lane on the left of the rows it spans (the library's `lane`),
//     leaving and reaching the side of its nodes, or the gap under / over them when another node sits on their left.
//
// Pure: no React, no DOM (tests/flows-graph.test.ts checks every node placed and no edge through a node).
import type { Edge, Node } from "@xyflow/react";
import { GRAPH, type FlowGraph, type GraphEdge, type GraphNode } from "@altasystem/ui-core";

export interface StepNodeData extends Record<string, unknown> {
  node: GraphNode;
  /** Drawn highlighted: the step open in the panel. */
  selected: boolean;
  /** The graph is drawn with a run (states, chips, "not started yet"). */
  withRun: boolean;
}
export interface FlowEdgeData extends Record<string, unknown> {
  /** The SVG path of the edge, in the graph's coordinates. */
  path: string;
  /** The corners of the path (curves: their two ends), for the tests. */
  points: [number, number][];
  kind: GraphEdge["kind"];
  /** A loop back's most rounds, written beside it. */
  max?: number;
  /** Where the loop back's label sits: the point it ends at (anchor "end") or starts from ("start"), its middle. */
  label?: { x: number; y: number; anchor: "start" | "end" };
  /** With a run: the step it comes from is not done yet (drawn faint). */
  idle: boolean;
  /** It touches the step open in the panel (drawn in ink). */
  lit: boolean;
}
export type StepNode = Node<StepNodeData, "step">;
export type FlowEdge = Edge<FlowEdgeData, "flow">;

/** Space between lanes, and from the nodes to the first lane. */
export const LANE = { gap: 14, first: 22 } as const;

/** The nodes, at the places the library gave, fixed (not dragged, not connected). */
export function toFlowNodes(g: FlowGraph, o: { selected?: string; withRun?: boolean } = {}): StepNode[] {
  return g.nodes.map(n => ({
    id: n.id, type: "step" as const,
    position: { x: n.x, y: n.y }, width: n.w, height: n.h,
    data: { node: n, selected: n.id === o.selected, withRun: !!o.withRun },
    draggable: false, connectable: false, selectable: false, focusable: false, deletable: false,
  }));
}

type Box = { x: number; y: number; w: number; h: number; layer: number; id: string };
const R = 6;
/** An orthogonal path through these corners, its corners rounded. */
function elbows(pts: [number, number][]): string {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1], [x, y] = pts[i], [nx, ny] = pts[i + 1];
    const r = Math.min(R, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2);
    const ax = x - Math.sign(x - px) * r, ay = y - Math.sign(y - py) * r;
    const bx = x + Math.sign(nx - x) * r, by = y + Math.sign(ny - y) * r;
    d += `L${ax} ${ay}Q${x} ${y} ${bx} ${by}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return `${d}L${lx} ${ly}`;
}

/** The edges, each with its path (see the header). `selected`: the step open, whose edges are drawn in ink. */
export function toFlowEdges(g: FlowGraph, o: { selected?: string } = {}): FlowEdge[] {
  const at = new Map<string, Box>(g.nodes.map(n => [n.id, n]));
  const gap = GRAPH.gapY;
  const rows = (lo: number, hi: number) => g.nodes.filter(n => n.layer > lo && n.layer < hi);
  const within = (lo: number, hi: number) => g.nodes.filter(n => n.layer >= lo && n.layer <= hi);
  // Long forward edges: each in a lane on the right, two that share rows in two lanes.
  const rightLanes: { lo: number; hi: number }[][] = [];
  const out: FlowEdge[] = [];
  for (const e of g.edges) {
    const a = at.get(e.from)!, b = at.get(e.to)!;
    let points: [number, number][];
    let path: string;
    let label: FlowEdgeData["label"];
    if (e.kind === "forward") {
      const sx = a.x + a.w / 2, sy = a.y + a.h, tx = b.x + b.w / 2, ty = b.y;
      if (b.layer - a.layer <= 1) {
        const my = sy + (ty - sy) / 2;
        points = [[sx, sy], [tx, ty]];
        path = `M${sx} ${sy}C${sx} ${my} ${tx} ${my} ${tx} ${ty}`;
      } else {
        const between = rows(a.layer, b.layer);
        const clear = !between.some(n => n.x - 10 < sx && sx < n.x + n.w + 10);
        const above = ty - gap / 2;
        if (clear) points = [[sx, sy], [sx, above], [tx, above], [tx, ty]];
        else {
          let lane = rightLanes.findIndex(l => l.every(x => x.hi <= a.layer || x.lo >= b.layer));
          if (lane < 0) { lane = rightLanes.length; rightLanes.push([]); }
          rightLanes[lane].push({ lo: a.layer, hi: b.layer });
          const x = Math.max(...between.map(n => n.x + n.w)) + LANE.first + lane * LANE.gap;
          const below = sy + gap / 2 - 4 + (lane % 3) * 4;
          points = [[sx, sy], [sx, below], [x, below], [x, above], [tx, above], [tx, ty]];
        }
        if (points[1][0] === points[2][0] && points[2][0] === points[3][0]) points = [points[0], points[3]];
        path = elbows(points.filter((p, i) => i === 0 || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1]));
      }
    } else {
      // A loop back from a (lower) to b (higher), on the left of every node of the rows it spans.
      const lane = e.lane ?? 0;
      const x = Math.min(...within(b.layer, a.layer).map(n => n.x)) - LANE.first - lane * LANE.gap;
      const leftOf = (n: Box) => g.nodes.some(m => m.layer === n.layer && m.x < n.x);
      const pts: [number, number][] = [];
      const sy = a.y + a.h / 2 + 8;
      if (leftOf(a)) { const below = a.y + a.h + gap / 2 + 4 + lane * 3; pts.push([a.x + 14, a.y + a.h], [a.x + 14, below], [x, below]); }
      else pts.push([a.x, sy], [x, sy]);
      const ty = b.y + b.h / 2 + 8;
      if (leftOf(b)) { const over = b.y - gap / 2 + 4 + lane * 3; pts.push([x, over], [b.x + 14, over], [b.x + 14, b.y]); }
      else pts.push([x, ty], [b.x, ty]);
      points = pts;
      path = elbows(points);
      label = leftOf(a) ? { x: a.x + 22, y: a.y + a.h + 10, anchor: "start" } : { x: a.x - 6, y: sy - 9, anchor: "end" };
    }
    out.push({
      id: e.id, source: e.from, target: e.to, type: "flow" as const,
      sourceHandle: e.kind === "back" ? "back-out" : "out", targetHandle: e.kind === "back" ? "back-in" : "in",
      data: {
        path, points, kind: e.kind, ...(e.kind === "back" ? { max: e.max } : {}), ...(label ? { label } : {}),
        idle: e.passed === false, lit: !!o.selected && (e.from === o.selected || e.to === o.selected),
      },
      focusable: false, selectable: false, deletable: false,
    });
  }
  return out;
}

/**
 * Where to look first: the whole flow when it reads at `min` zoom or more, else at `min` (the top in view), never
 * wider than the canvas nor larger than 1:1; centred across.
 */
export function firstViewport(g: Pick<FlowGraph, "width" | "height" | "nodes">, box: { width: number; height: number }, o: { pad?: number; min?: number } = {}) {
  const pad = o.pad ?? 32, min = o.min ?? 0.75;
  const left = Math.min(0, ...g.nodes.map(n => n.x)) - 70, right = Math.max(g.width, ...g.nodes.map(n => n.x + n.w)) + 70;
  const fitWidth = (box.width - 2 * pad) / (right - left), fitAll = (box.height - 2 * pad) / (g.height + 16);
  const zoom = Math.max(0.3, Math.min(1, fitWidth, Math.max(fitAll, min)));
  const x = (box.width - (right - left) * zoom) / 2 - left * zoom;
  return { x, y: pad, zoom };
}
