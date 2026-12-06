// The machine runtime every flow of the library uses (docs/ui/DESIGN.md §2.3). A machine is pure: `reduce` takes a
// state and an event and returns the next state and the effects to perform, as data. The store runs the effects
// through a function the caller gives (the only code that touches a client or a timer), so a test gives a fake one.
// No dependency, no class to extend.

/** A flow: its closed list of states, its first state, and its pure, total reducer. */
export interface Machine<S extends { state: string }, E, X, I = void> {
  /** The closed list `S.state` takes its values from (copied to `data-state` by the element). */
  readonly states: readonly S["state"][];
  initial(input: I): S;
  /** Pure and total: an event that does not apply returns `s` unchanged (same object) and no effect. */
  reduce(s: S, e: E): { s: S; fx?: X[] };
}

/** What a store gives the effect runner: a way to send events back, and whether the store has stopped. */
export interface FxContext<E> {
  send(e: E): void;
  readonly stopped: boolean;
  /** Called when the store stops (a poll timer cleared, a request ignored). */
  onStop(fn: () => void): void;
}
export type Perform<E, X> = (fx: X, ctx: FxContext<E>) => void;

export interface Store<S, E> {
  get(): S;
  send(e: E): void;
  /** Called with the new state after every change (not with the current state at once). Returns the unsubscribe. */
  subscribe(fn: (s: S) => void): () => void;
  /** Ends the flow: no more events are taken, the effects' cleanups run (polls end, secrets cleared). */
  stop(): void;
  readonly stopped: boolean;
}

/** Starts a machine. Events sent while one is being handled are queued, so `reduce` never runs inside itself. */
export function run<S extends { state: string }, E, X, I>(m: Machine<S, E, X, I>, input: I, perform: Perform<E, X> = () => {}): Store<S, E> {
  let s = m.initial(input);
  let stopped = false, busy = false;
  const queue: E[] = [];
  const subs = new Set<(s: S) => void>();
  const cleanups: (() => void)[] = [];
  const ctx: FxContext<E> = {
    send: e => store.send(e),
    get stopped() { return stopped; },
    onStop: fn => { if (stopped) fn(); else cleanups.push(fn); },
  };
  const store: Store<S, E> = {
    get: () => s,
    get stopped() { return stopped; },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
    send(e) {
      if (stopped) return;
      queue.push(e);
      if (busy) return;
      busy = true;
      try {
        while (queue.length && !stopped) {
          const { s: next, fx } = m.reduce(s, queue.shift()!);
          const changed = next !== s;
          s = next;
          if (changed) for (const fn of [...subs]) fn(s);
          for (const x of fx ?? []) perform(x, ctx);
        }
      } finally { busy = false; }
    },
    stop() {
      if (stopped) return;
      stopped = true;
      queue.length = 0;
      for (const fn of cleanups.splice(0)) { try { fn(); } catch { /* a cleanup never stops the others */ } }
      subs.clear();
    },
  };
  return store;
}

/** For tests: the states and effects a list of events goes through, with no runner. */
export function trace<S extends { state: string }, E, X, I>(m: Machine<S, E, X, I>, from: S, events: E[]): { s: S; fx: X[] }[] {
  const out: { s: S; fx: X[] }[] = [];
  let s = from;
  for (const e of events) { const r = m.reduce(s, e); s = r.s; out.push({ s, fx: r.fx ?? [] }); }
  return out;
}

/** The same state with some fields changed (keeps `reduce` short and its results new objects). */
export const patch = <S extends object>(s: S, p: Partial<S>): S => ({ ...s, ...p });
