// The devices paired with this Mac, a section of Settings › This Mac (alta-devices-0.1 §2): the list, a code to pair one,
// one withdrawn after a second press. The code is drawn here, on this page alone: it goes in no address, no storage and
// no text, and leaves the page when it is used, when it ends, or when the section closes.
import { useCallback, useEffect, useMemo, useState } from "react";
import { qrMatrix, qrSvgPath } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { RunDrawer } from "./RunDrawer";
import { devicesWords as t } from "./strings-devices";

export interface Device { id: string; name: string; platform: string; at: string }
export interface Devices { origin: string | null; canSet?: boolean; devices: Device[] }
export interface Pairing { origin: string; code: string; expiresAt: string }

/** What the QR code says to the app: where this Mac is, and the code. */
export const pairingLink = (p: Pick<Pairing, "origin" | "code">) => `alta://pair?${new URLSearchParams({ origin: p.origin, code: p.code })}`;
/** The time left, `m:ss`, or null once over. */
export function timeLeft(expiresAt: string, now: number): string | null {
  const s = Math.ceil((Date.parse(expiresAt) - now) / 1000);
  return s > 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : null;
}

async function call<T>(token: string, path: string, post = false): Promise<T | undefined> {
  try {
    const r = await fetch(path, { method: post ? "POST" : "GET", headers: { "X-Alta-Token": token, ...(post ? { "Content-Type": "application/json" } : {}) }, ...(post ? { body: "{}" } : {}) });
    return r.ok ? ((await r.json()) as T) : undefined;
  } catch { return undefined; }
}

function Code({ link, label }: { link: string; label: string }) {
  const qr = useMemo(() => qrMatrix(link), [link]), size = qr.length + 8;
  // Black on white in both looks: a camera reads it.
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} width="220" height="220" shapeRendering="crispEdges" style={{ display: "block", margin: "12px 0" }} data-part="pairing-code">
      <rect width={size} height={size} fill="#fff" />
      <path d={qrSvgPath(qr)} fill="#000" />
    </svg>
  );
}

export function DevicesSection({ lang, session }: { lang: Lang; session: Session }) {
  const { token, client } = session;
  const [state, setState] = useState<Devices | "failed">();
  const [pairing, setPairing] = useState<Pairing & { known: string[] }>();
  const [now, setNow] = useState(() => Date.now());
  const [access, setAccess] = useState<"on" | "off">();
  const [asked, setAsked] = useState<string>();
  const [said, setSaid] = useState<{ ok: boolean; text: string }>();
  const read = useCallback(async () => { if (token) setState((await call<Devices>(token, "/api/devices")) ?? "failed"); }, [token]);
  useEffect(() => {
    void read();
    const again = () => void read();
    window.addEventListener("focus", again);
    return () => window.removeEventListener("focus", again);
  }, [read]);
  const list = state && state !== "failed" ? state : undefined;
  const left = pairing && timeLeft(pairing.expiresAt, now);
  const waiting = !!left;
  // While a code waits: its time each second, the list every two.
  useEffect(() => {
    if (!waiting) return;
    const clock = setInterval(() => setNow(Date.now()), 1000), look = setInterval(() => void read(), 2000);
    return () => { clearInterval(clock); clearInterval(look); };
  }, [waiting, read]);
  useEffect(() => {
    const come = pairing && list?.devices.find(d => !pairing.known.includes(d.id));
    if (come) { setPairing(undefined); setSaid({ ok: true, text: t(lang, "paired", { name: come.name }) }); }
  }, [pairing, list, lang]);
  if (!token) return null;

  const pair = async () => {
    setSaid(undefined);
    const p = await call<Pairing>(token, "/api/devices/pairings", true);
    if (!p) return setSaid({ ok: false, text: t(lang, "refused") });
    setNow(Date.now());
    setPairing({ ...p, known: (list?.devices ?? []).map(d => d.id) });
  };
  const withdraw = async (id: string) => {
    setAsked(undefined);
    const done = await call(token, `/api/devices/${id}/revoke`, true);
    setSaid(done ? undefined : { ok: false, text: t(lang, "refused") });
    await read();
  };
  const link = (part: string, text: string, act: () => void, label?: string) => <button type="button" className="system-link" data-part={part} aria-label={label} onClick={act}>{text}</button>;
  return (
    <section className="system-section" aria-labelledby="machine-devices" data-part="devices">
      <h2 className="system-sec" id="machine-devices">{t(lang, "title")}</h2>
      <p className="system-quiet">{t(lang, "lead")}</p>
      {state === "failed" ? <p className="notice" role="alert">{t(lang, "failed")} {link("devices-again", t(lang, "again"), () => void read())}</p>
      : !list ? <p className="system-quiet system-note">{t(lang, "loading")}</p>
      : !list.origin ? (
        <p className="system-quiet system-note">{t(lang, list.canSet ? "closed" : "off")} {list.canSet && link("devices-open", t(lang, "open"), () => setAccess("on"))}</p>
      ) : (
        <>
          {!list.devices.length && !pairing && <p className="system-quiet system-note">{t(lang, "none")}</p>}
          {!!list.devices.length && (
            <dl className="system-kv">
              {list.devices.map(d => (
                <div className="system-kv-row" key={d.id} data-device={d.id}>
                  <dt>{d.name}</dt>
                  <dd>{asked === d.id ? t(lang, "sure", { name: d.name }) : t(lang, "since", { date: new Date(d.at).toLocaleDateString(lang, { dateStyle: "long" }) })}</dd>
                  <dd className="system-kv-act">
                    {asked === d.id
                      ? <>{link("device-withdraw-yes", t(lang, "withdraw"), () => void withdraw(d.id), t(lang, "withdrawLabel", { name: d.name }))} {link("device-keep", t(lang, "keep"), () => setAsked(undefined))}</>
                      : link("device-withdraw", t(lang, "withdraw"), () => setAsked(d.id), t(lang, "withdrawLabel", { name: d.name }))}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {pairing ? (
            <div data-part="pairing">
              {left ? <><p className="system-quiet system-note">{t(lang, "scan")}</p><Code link={pairingLink(pairing)} label={t(lang, "code")} /><p className="system-quiet">{t(lang, "left", { time: left })}</p></>
                : <p role="status">{t(lang, "over")} {link("pair-new", t(lang, "new"), () => void pair())}</p>}
              {link("pair-close", t(lang, "cancel"), () => setPairing(undefined))}
            </div>
          ) : <p>{link("pair", t(lang, "pair"), () => void pair())} {list.canSet && link("devices-close", t(lang, "shut"), () => setAccess("off"))}</p>}
          {said && <p role={said.ok ? "status" : "alert"} className={said.ok ? "system-quiet" : "notice"}>{said.text}</p>}
        </>
      )}
      {access && <RunDrawer name="devices" run={{ executor: "devices.access", args: { state: access } }} title={t(lang, access === "on" ? "open" : "shut")} crumb={t(lang, "title")} close={t(lang, "cancel")} lang={lang} client={client} onClose={() => { setAccess(undefined); setPairing(undefined); void read(); }} />}
    </section>
  );
}
