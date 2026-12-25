// An app for Alta OS (rfcs/0017): its page in a frame filling the content area, served by the same server on the same
// origin (/apps/<app id>/). Alta OS tells it the language and the look; it may ask Alta OS to open one of its pages, or
// say which of its entries is shown. Any other message, or one from another origin or another window, is ignored.
import { useEffect, useMemo, useRef } from "react";
import { appHash, type AppRoute } from "../chrome/pages";
import { tr, textIn, type Lang } from "../i18n/strings";
import { frameSrc, openHash, readMessage, toApp, type App } from "./apps";

const scheme = (): "light" | "dark" => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

export function AppPage({ app, route, lang, token, onNav }: { app: App | undefined; route: AppRoute; lang: Lang; token?: string; onNav(id: string): void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  // The frame's address is set once per app and entry: a change of language or look is a message, not a reload.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const src = useMemo(() => (app ? frameSrc(app, { token, lang, theme: scheme(), nav: route.nav }) : ""), [app?.id, route.nav, token]);
  useEffect(() => {
    const post = (m: ReturnType<typeof toApp>) => frame.current?.contentWindow?.postMessage(m, location.origin);
    post(toApp({ type: "lang", lang }));
  }, [lang]);
  useEffect(() => {
    const q = matchMedia("(prefers-color-scheme: dark)");
    const on = () => frame.current?.contentWindow?.postMessage(toApp({ type: "theme", theme: scheme() }), location.origin);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      const m = readMessage(e.data);
      if (!m || !app) return;
      if (m.type === "open") location.hash = openHash(m);
      else if (m.type === "nav" && app.nav.some(n => n.id === m.id)) {
        // The address follows without a reload of the frame (no hashchange): the left bar marks the entry.
        history.replaceState(null, "", appHash({ app: app.id, nav: m.id }));
        onNav(m.id);
      }
    };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, [app, onNav]);
  if (!app) return <main className="main"><div className="page"><p className="notice" role="alert" data-part="missing">{tr(lang, "apps.missing")} <a className="link" href="#apps">{tr(lang, "apps.all")}</a></p></div></main>;
  const entry = app.nav.find(n => n.id === route.nav) ?? app.nav[0];
  return (
    <main className="app-frame" id={`app-${app.id}`}>
      <iframe ref={frame} src={src} title={tr(lang, "apps.frame", { app: textIn(app.name, lang), entry: textIn(entry?.label, lang) })} allow="microphone" />
    </main>
  );
}
