// One element of the UI library inside React: its attributes and properties set, its events listened to. The
// attributes first, then the properties (an element reads its source again when `source` is set), each only when it
// changes; handlers can change on every render without listening again. An element drawn before its attributes are
// set draws itself again when they change (its buttons read the current state, tests/ui/flows.spec.ts of Alta OS).
import { createElement, useLayoutEffect, useRef, type RefObject } from "react";

type Handlers = Record<string, (detail: never, e: CustomEvent) => void>;

export function AltaElement<T extends HTMLElement = HTMLElement>({ tag, attrs = {}, props = {}, on = {}, className, elRef }: {
  tag: string;
  /** Attributes: a string sets it, `true` sets it empty, `undefined` / `false` removes it. */
  attrs?: Record<string, string | boolean | undefined>;
  /** Properties, set when they change (the element compares nothing itself). */
  props?: Record<string, unknown>;
  /** Events by name: the handler gets the event's detail. */
  on?: Handlers;
  className?: string;
  elRef?: RefObject<T | null>;
}) {
  const ref = useRef<T>(null);
  const handlers = useRef(on);
  handlers.current = on;

  useLayoutEffect(() => { if (elRef) elRef.current = ref.current; });
  const names = Object.keys(on).sort().join(" ");
  // Listening comes first: an element may answer as soon as its source is set.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !names) return;
    const listeners = names.split(" ").map(n => [n, (e: Event) => handlers.current[n]?.((e as CustomEvent).detail as never, e as CustomEvent)] as const);
    for (const [n, f] of listeners) el.addEventListener(n, f);
    return () => { for (const [n, f] of listeners) el.removeEventListener(n, f); };
  }, [names]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    for (const [k, v] of Object.entries(attrs)) {
      const want = v === true ? "" : typeof v === "string" ? v : null;
      if (el.getAttribute(k) !== want) { if (want === null) el.removeAttribute(k); else el.setAttribute(k, want); }
    }
    const rec = el as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(props)) if (rec[k] !== v) rec[k] = v;
  });

  return createElement(tag, { ref, className });
}
