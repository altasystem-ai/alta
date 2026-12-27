// A run followed from a page: its next view, read after `everyMs`. A read that fails (the server restarts, the network
// is away) says nothing of the run: it is read again. A run the server no longer knows (404, forgotten at a restart)
// will never answer: it is shown as failed, with the reason.
import { AltaError, type AltaClient, type RunView } from "@altasystem/ui-core";

const LOST = { en: "Alta restarted meanwhile and no longer follows this action. Its effect is to be checked before starting it again.", fr: "Alta a redémarré entre-temps et ne suit plus cette action. Son effet est à vérifier avant de la relancer." };

/** Reads the run's next view and gives it to `onView`, once. Returns what stops it. */
export function followRun(client: Pick<AltaClient, "run">, run: RunView, everyMs: number, onView: (v: RunView) => void): () => void {
  let gone = false, timer: ReturnType<typeof setTimeout>;
  const next = () => {
    timer = setTimeout(() => {
      client.run(run.id).then(v => { if (!gone) onView(v); }, e => {
        if (gone) return;
        if (e instanceof AltaError && e.status === 404) onView({ ...run, state: "failed", result: { ok: false, message: LOST } as RunView["result"] });
        else next();
      });
    }, everyMs);
  };
  next();
  return () => { gone = true; clearTimeout(timer); };
}

/** The run once it ended, followed the same way. */
export async function runEnded(client: Pick<AltaClient, "run">, run: RunView, everyMs: number): Promise<RunView> {
  let r = run;
  while (r.state === "running") { const now = r; r = await new Promise<RunView>(ok => followRun(client, now, everyMs, ok)); }
  return r;
}
