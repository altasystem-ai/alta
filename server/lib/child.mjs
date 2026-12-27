// How a program the server started ends (executors, the flows' steps). A program can ignore a polite stop, and one it
// started can keep its output open after it is gone (a service put in the background): neither may leave a run waiting
// for ever, with the machine held for it.

/** How long a program asked to stop has to clean up before it is ended. */
export const STOP_GRACE_MS = 30_000;
/** How long its output is still read once a program has ended while something else keeps it open. */
export const DRAIN_MS = 5_000;

/** Asks a program to stop, then ends it when it has not after `graceMs`. */
export function stopChild(child, graceMs = STOP_GRACE_MS) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  child.kill("SIGTERM");
  const t = setTimeout(() => child.kill("SIGKILL"), graceMs);
  t.unref?.();
  child.once("exit", () => clearTimeout(t));
}

/**
 * Calls `done(code)` once, when the program has ended and its output was read (-1: ended by a signal). Output kept open
 * by another program is let go `drainMs` after the end.
 */
export function onEnded(child, done, drainMs = DRAIN_MS) {
  let over = false, timer;
  const end = code => { if (over) return; over = true; clearTimeout(timer); done(code ?? -1); };
  child.on("exit", code => {
    timer = setTimeout(() => { child.stdout?.destroy(); child.stderr?.destroy(); end(code); }, drainMs);
  });
  child.on("close", end);
}
