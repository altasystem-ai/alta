// The graph of the memory (graph-scene.ts) in the page: the canvas, the kinds at the left (each shown or not), the
// replay at the bottom. The scene is made once for the pages read, and told what to show; it is loaded apart, with
// three.js, when the graph is opened.
import { useEffect, useMemo, useRef, useState } from "react";
import type { MemoryIndexPage, MemoryKind } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import type { MemoryScene, SceneNode, SceneState } from "./graph-scene";
import { KINDS, colorOf, monthNumber } from "./kinds";
import { count, monthWords, t, tn } from "./strings";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const UNNAMED = "alta-os.memory.unnamed";
/** The replay lasts this long, whatever the years. */
const REPLAY_MS = 18_000;

/** One scene on an element: made for `nodes` and `links`, told `state`, gone with the element. `failed`: no 3D here. */
function useScene(nodes: SceneNode[], links: [string, string, number][], state: SceneState, onPick: (id: string | undefined) => void, scattered = false) {
  const host = useRef<HTMLDivElement>(null), scene = useRef<MemoryScene>(undefined), now = useRef({ state, onPick });
  now.current = { state, onPick };
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let gone = false;
    void import("./graph-scene").then(({ MemoryScene: Made }) => {
      if (gone || !host.current) return;
      scene.current = new Made(host.current, nodes, links, { still: still(), scattered, over: () => [...host.current?.parentElement?.querySelectorAll(".memory-legend, .memory-replay") ?? []].map(e => e.getBoundingClientRect()), onPick: id => now.current.onPick(id) });
      scene.current.show(now.current.state);
    }).catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; scene.current?.dispose(); scene.current = undefined; };
  }, [nodes, links, scattered]);
  useEffect(() => { scene.current?.show(state); }, [state]);
  return { host, failed };
}

export function GraphStage({ lang, pages, links, hidden, toggle, found, selected, pick, covered }: {
  lang: Lang; pages: MemoryIndexPage[]; links: [string, string, number][];
  hidden: ReadonlySet<MemoryKind>; toggle(k: MemoryKind): void;
  /** What a search found, by id; undefined without a search. */
  found?: ReadonlySet<string>;
  selected?: string; pick(id?: string): void;
  /** The width the open page covers at the right. */
  covered: number;
}) {
  const nodes = useMemo(() => pages.map((p): SceneNode => ({ id: p.id, title: p.title, kind: p.kind, color: colorOf(p.kind), size: p.moments, months: p.months.map(([m, n]) => [monthNumber(m), n]) })), [pages]);
  const [first, last] = useMemo(() => [Math.min(...pages.map(p => monthNumber(p.first))), Math.max(...pages.map(p => monthNumber(p.last)))], [pages]);
  const [until, setUntil] = useState<number>();
  const [playing, setPlaying] = useState(false);
  const [unnamed, setUnnamed] = useState(() => { try { return localStorage.getItem(UNNAMED) === "1"; } catch { return false; } });
  const names = () => { setUnnamed(!unnamed); try { if (unnamed) localStorage.removeItem(UNNAMED); else localStorage.setItem(UNNAMED, "1"); } catch { /* kept for this window only */ } };
  const state = useMemo((): SceneState => ({ hidden, found, selected, until, covered, unnamed }), [hidden, found, selected, until, covered, unnamed]);
  const { host, failed } = useScene(nodes, links, state, pick);
  useEffect(() => {
    if (!playing) return;
    const every = Math.max(60, REPLAY_MS / (last - first + 1));
    const tm = setInterval(() => setUntil(m => { const next = (m ?? first - 1) + 1; return next > last ? undefined : next; }), every);
    return () => clearInterval(tm);
  }, [playing, first, last]);
  // At the end of the replay the memory is today's again.
  useEffect(() => { if (playing && until === undefined) setPlaying(false); }, [playing, until]);
  const there = until === undefined ? pages : pages.filter(p => monthNumber(p.first) <= until);
  return (
    <>
      <div className="memory-graph" ref={host} role="img" aria-label={t(lang, "graph")} data-part="graph">
        {failed && <p className="memory-no3d" role="alert">{t(lang, "graph.no3d")}</p>}
      </div>
      <ul className="memory-legend" aria-label={t(lang, "kinds")}>
        {KINDS.map(({ kind, color }) => {
          const n = there.filter(p => p.kind === kind).length;
          return (
            <li key={kind}><button type="button" aria-pressed={!hidden.has(kind)} data-kind={kind} onClick={() => toggle(kind)}>
              <i style={{ background: color, color }} aria-hidden="true" /><span>{t(lang, `kind.${kind}`)}</span><b>{count(n, lang)}</b>
            </button></li>
          );
        })}
        <li className="memory-names"><button type="button" aria-pressed={!unnamed} data-part="names" onClick={names}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d={unnamed ? "M1 8s2.5-4.5 7-4.5S15 8 15 8s-2.5 4.5-7 4.5S1 8 1 8z M2 14L14 2" : "M1 8s2.5-4.5 7-4.5S15 8 15 8s-2.5 4.5-7 4.5S1 8 1 8z M8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
          <span>{t(lang, "graph.names")}</span>
        </button></li>
      </ul>
      {last > first && (
        <div className="memory-replay" data-part="replay">
          <button type="button" aria-label={t(lang, playing ? "pause" : "play")} onClick={() => { if (!playing && until === undefined) setUntil(first); setPlaying(!playing); }}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d={playing ? "M3 2h3.5v12H3z M9.5 2H13v12H9.5z" : "M4 2l10 6-10 6z"} fill="currentColor" /></svg>
          </button>
          <input type="range" min={first} max={last} step={1} value={until ?? last} aria-label={t(lang, "when")} aria-valuetext={until === undefined ? t(lang, "today") : monthWords(until, lang)}
            onChange={e => { const v = Number(e.target.value); setPlaying(false); setUntil(v >= last ? undefined : v); }} />
          <span className="memory-replay-when">{until === undefined ? t(lang, "today") : monthWords(until, lang)}</span>
          <span className="memory-replay-n">{tn(lang, "pages.n", there.length)}</span>
        </div>
      )}
    </>
  );
}

const NOTHING: ReadonlySet<string> = new Set();
/** A memory with no page yet: a point a source kept, lit once it is read. */
export function SourcesSky({ sources, read }: { sources: number; read: number }) {
  const n = Math.min(1400, sources), lit = sources ? Math.round(n * read / sources) : 0;
  const nodes = useMemo(() => Array.from({ length: n }, (_, i): SceneNode => {
    // The read ones are spread among the others.
    const on = Math.floor((i + 1) * lit / n) > Math.floor(i * lit / n);
    return { id: String(i), title: "", kind: on ? "read" : "kept", color: on ? KINDS[i % KINDS.length].color : "#59617d", size: on ? 3 : 1, months: [] };
  }), [n, lit]);
  const links = useMemo((): [string, string, number][] => [], []);
  const state = useMemo((): SceneState => ({ hidden: NOTHING, covered: 0 }), []);
  const { host } = useScene(nodes, links, state, () => {}, true);
  return <div className="memory-graph" ref={host} aria-hidden="true" data-part="sky" />;
}
