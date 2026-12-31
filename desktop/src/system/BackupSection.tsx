// The backup of this Mac, a section of Settings › This Mac: what the server reads (GET /api/backup,
// server/lib/backup-state.mjs) and its four actions, each behind its plan card in a drawer: a disk chosen
// (`backup.init`), a backup now (`backup.run`), the one of every night (`backup.schedule`), a restore tested
// (`backup.restore-test`). Read again each time the window is back in front (a disk just plugged in).
import { useCallback, useEffect, useState } from "react";
import type { Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { RunDrawer, type DrawerRun } from "./RunDrawer";
import { backupWords as t } from "./strings-backup";

export interface BackupTarget { connector: "local-disk" | "r2"; disk?: string; here?: boolean; ageHours: number | null; fresh: boolean; restore: "passed" | "failed" | "none" }
export type Backup = { supported: false } | { supported: true; example?: boolean; installed: boolean; night: boolean | null; targets: BackupTarget[]; disks: string[] };

export async function readBackup(token: string | undefined, f: typeof fetch = fetch): Promise<Backup | undefined> {
  try {
    const r = await f("/api/backup", { headers: { "X-Alta-Token": token ?? "" } });
    return r.ok ? ((await r.json()) as Backup) : undefined;
  } catch { return undefined; }
}

/** How old the last backup is, in words. */
export function ageWords(lang: Lang, hours: number | null): string {
  if (hours === null) return t(lang, "last.none");
  if (hours < 1) return t(lang, "last.now");
  return hours < 48 ? t(lang, "last.hours", { n: Math.round(hours) }) : t(lang, "last.days", { n: Math.round(hours / 24) });
}
const Dot = ({ ok }: { ok: boolean }) => <span className="system-dot" data-ok={ok ? "" : undefined} aria-hidden="true" />;

export function BackupSection({ lang, session }: { lang: Lang; session: Session }) {
  const [state, setState] = useState<Backup | "failed">();
  const [run, setRun] = useState<{ run: DrawerRun; title: string }>();
  const { token, client } = session;
  const read = useCallback(() => { void readBackup(token).then(s => setState(s ?? "failed")); }, [token]);
  useEffect(() => {
    if (!token) return;
    read();
    window.addEventListener("focus", read);
    return () => window.removeEventListener("focus", read);
  }, [token, read]);
  if (!token || (state && state !== "failed" && !state.supported)) return null;
  const now = state && state !== "failed" && state.supported ? state : undefined;
  const example = !!now?.example, targets = now?.targets ?? [], disk = targets.find(x => x.connector === "local-disk");
  const button = (part: string, label: string, executor: string, args: Record<string, unknown>) => (
    <button key={part} type="button" className="system-link" disabled={example} data-part={part} onClick={() => setRun({ run: { executor, args }, title: label })}>{label}</button>
  );
  const others = (now?.disks ?? []).filter(d => d !== disk?.disk);
  const choices = others.map(d => button(`backup-use-${d}`, t(lang, "use", { disk: d }), "backup.init", { connector: "local-disk", target: `/Volumes/${d}` }));
  const whole = targets.some(x => x.fresh && x.restore === "passed") && now?.night === true;
  const row = (key: string, title: string, ok: boolean | undefined, words: string, act?: React.ReactNode) => (
    <div className="system-kv-row" key={key} data-setting={key}>
      <dt>{title}</dt>
      <dd>{ok !== undefined && <Dot ok={ok} />}{words}</dd>
      <dd className="system-kv-act">{act}</dd>
    </div>
  );
  return (
    <section className="system-section" aria-labelledby="machine-backup" data-part="backup">
      <h2 className="system-sec" id="machine-backup">{t(lang, "title")}</h2>
      <p className="system-quiet">{t(lang, "lead")}</p>
      {state === "failed" ? (
        <p className="notice" role="alert">{t(lang, "failed")} <button type="button" className="system-link" onClick={read}>{t(lang, "again")}</button></p>
      ) : !now ? <p className="system-quiet system-note">{t(lang, "loading")}</p>
      : !now.installed ? <p className="system-quiet system-note">{t(lang, "absent")}</p> : (
        <>
          <p className="system-restart-sum" role="status" data-ready={whole ? "" : undefined}>{t(lang, !targets.length ? "none" : whole ? "ready" : "attention")}</p>
          <dl className="system-kv">
            {!targets.length && row("disk", t(lang, "disk"), undefined, choices.length ? "" : t(lang, "noDisk"), choices)}
            {targets.map(x => {
              const c = x.connector, args = { connector: c };
              return [
                c === "r2" ? row(`${c}-place`, t(lang, "bucket"), undefined, "")
                  : row(`${c}-place`, t(lang, "disk"), x.disk ? !!x.here : undefined, !x.disk ? t(lang, "disk.own") : x.here ? x.disk : t(lang, "disk.away", { disk: x.disk }), x.disk ? choices : undefined),
                row(`${c}-last`, t(lang, "last"), x.fresh, ageWords(lang, x.ageHours), x.here !== false && button(`backup-run-${c}`, t(lang, "run"), "backup.run", args)),
                row(`${c}-restore`, t(lang, "restore"), x.restore === "passed", t(lang, `restore.${x.restore}`), x.here !== false && x.ageHours !== null && button(`backup-test-${c}`, t(lang, "test"), "backup.restore-test", args)),
              ];
            })}
            {!!targets.length && row("night", t(lang, "night"), now.night === true, t(lang, now.night === null ? "night.unknown" : now.night ? "night.on" : "night.off"),
              now.night !== null && button("backup-night", t(lang, now.night ? "turnOff" : "turnOn"), "backup.schedule", { state: now.night ? "off" : "on" }))}
          </dl>
          {!!targets.length && <p className="system-restart-risk">{t(lang, "note")}</p>}
          {example && <p className="system-quiet system-note">{t(lang, "example")}</p>}
        </>
      )}
      {run && <RunDrawer name="backup" run={run.run} title={run.title} crumb={t(lang, "crumb")} close={t(lang, "close")} lang={lang} client={client} onClose={() => { setRun(undefined); read(); }} />}
    </section>
  );
}
