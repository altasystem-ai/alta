// The Mac password of a base install started from the page (setup.brew, setup.alta-os, setup.machine with the secret
// way `page`; for a Mac with no screen session: setup.base uses macOS's own dialog instead), served to sudo without a
// Terminal:
//
//   install-alta-os.sh runs with SUDO_ASKPASS=<engine/scripts/install/alta-askpass> and ALTA_ASKPASS_FIFO=<pipe>.
//   Every `sudo -A` (the script's, Homebrew's installer, softwareupdate) runs the helper, which reads one line from
//   the pipe. This module serves that line, from the run's Buffer, each time a reader opens the pipe.
//
// Why a named pipe: the password must never be in argv (ps), the environment (ps eww, every child), a file, or a
// tty that is not there. A FIFO holds no data on disk; it lives in a private folder (0700, mkdtemp), mode 0600, owned
// by this user (the helper checks it), for the length of the run only. A plain inherited fd cannot serve sudo's
// several asks (one read empties it, and sudo may close extra fds). A sudo timestamp primed once with `sudo -S -v`
// would not help either: with no tty it is tied to the parent process, so Homebrew's own sudo calls would not see it.
//
// The server writes with O_NONBLOCK (no thread waits on the pipe): every 50 ms it tries to open it for writing; ENXIO
// means no reader yet. At most `maxReads` answers; `stop()` unblocks a reader still waiting (it gets an empty line,
// so sudo fails), removes the pipe and its folder, and fills the Buffer with zeros. Nothing is logged but the count.
//
// Not an executor: the engine only loads the files its table names.

import { execFile } from "node:child_process";
import { closeSync, constants, openSync, writeSync } from "node:fs";
import { chmod, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const MKFIFO = "/usr/bin/mkfifo";
const NL = Buffer.from("\n");

/** The password as given in the page, without a final newline or carriage return (a view, no copy). */
export function passwordLine(buf) {
  let e = buf.length;
  while (e > 0 && (buf[e - 1] === 0x0a || buf[e - 1] === 0x0d)) e--;
  const v = buf.subarray(0, e);
  // One line only: a newline inside would end sudo's read early.
  return v.length && !v.includes(0x0a) && !v.includes(0x0d) ? v : null;
}

/**
 * Serves `buf` (a Buffer: the password) on a new named pipe. Resolves { fifo, reads(), stop() }. `stop()` always zeroes
 * `buf`, whatever happened.
 */
export async function servePassword(buf, { maxReads = 200, everyMs = 50 } = {}) {
  const dir = await mkdtemp(join(tmpdir(), "alta-askpass-"));
  await chmod(dir, 0o700);
  const fifo = join(dir, "pw");
  try {
    await new Promise((resolve, reject) => execFile(MKFIFO, ["-m", "600", fifo], { timeout: 5000 }, e => (e ? reject(e) : resolve())));
  } catch (e) {
    buf.fill(0);
    await rm(dir, { recursive: true, force: true });
    throw new Error("could not make the password pipe", { cause: e });
  }
  let reads = 0, stopped = false;
  const tick = () => {
    if (stopped || reads >= maxReads) return;
    let fd;
    try { fd = openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK); } catch { return; }   // ENXIO: nobody reads yet
    try { writeSync(fd, buf); writeSync(fd, NL); reads++; } catch { /* the reader left: the next tick tries again */ } finally { closeSync(fd); }
  };
  const timer = setInterval(tick, everyMs);
  return {
    fifo,
    reads: () => reads,
    async stop() {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
      // A reader still blocked on the pipe gets an empty answer (sudo then fails) instead of waiting forever.
      try { const fd = openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK); closeSync(fd); } catch { /* no reader blocked: nothing to release */ }
      buf.fill(0);
      await rm(dir, { recursive: true, force: true });
    },
  };
}
