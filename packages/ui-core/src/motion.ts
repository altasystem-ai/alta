// The motion tokens as numbers, for the rare script that must know a duration (docs/ui/DESIGN.md §5). The CSS twin
// is packages/ui/styles/tokens.css; tests/ui-tokens.test.ts checks the two agree. A flow never waits for an
// animation: these numbers only pace what the page shows (the pause after a pick), never what the machine decides.

export const MOTION = {
  instant: 80,
  fast: 140,
  base: 220,
  mark: 240,
  pick: 260,
  slow: 360,
  progress: 600,
} as const;
export type MotionToken = keyof typeof MOTION;

export const EASE = {
  standard: "cubic-bezier(.2, 0, 0, 1)",
  enter: "cubic-bezier(0, 0, 0, 1)",
  exit: "cubic-bezier(.3, 0, 1, 1)",
  emphasis: "cubic-bezier(.34, 1.56, .64, 1)",
} as const;

/** Whether movement is off for this node: the person's setting, or `data-motion="off"` on an ancestor. */
export function motionOff(node?: Element | null): boolean {
  if (node?.closest?.('[data-motion="off"]')) return true;
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A duration in ms, 0 when movement is off. */
export const duration = (t: MotionToken, node?: Element | null) => (motionOff(node) ? 0 : MOTION[t]);
