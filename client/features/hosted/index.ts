// Hosted worlds only (a VM behind the gateway). On the Mac this feature shows nothing and sends nothing.
//   - the funnel: a quest done goes to the control plane through the game's own server ("first-quest", "quest");
//   - a small pill with the time left of a free world, which opens the "Keep this world" panel: the paid plans (sizes,
//     prices, what each runs), and a button per plan that opens the payment page (the provider's page: the card never
//     reaches the game). Once paid, the control plane removes the end and moves the world to the bigger machine;
//   - the "Browser" tab: the agent's own browser, live, so the player signs in to their sites (mail, notes…) in it
//     themselves. The session stays in their world; what they type goes to the site, never through the game.
import { registerPanel, registerWindowTab, type App, type Feature } from "../../app/registry";
import "./hosted.css";

interface Lease { mode: string; tier?: "free" | "paid"; endsAt?: string | null; energy?: { left: number } | null }
interface PlanView { id: string; label: { en: string; fr?: string }; explains: { en: string; fr?: string }; cpu: number; memMb: number; diskGb: number; priceMonthly: number; currency: string }

export function leftText(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60_000));
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`;
}
export function priceText(cents: number, currency: string, lang: string): string {
  return new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-US", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);
}

export const feature: Feature = {
  id: "hosted",
  init(app) {
    let rank = 0;
    app.bus.on("quest:done", ({ view }) => {
      if (app.S.host?.mode !== "hosted") return;
      rank++;
      app.api.call("/api/host/events", { method: "POST", body: JSON.stringify({ type: "quest", value: rank, detail: view.quest.uid }) }).catch(() => {});
    });

    let lease: Lease | null = null, at = 0, paywallSent = false;
    let browser: string | null | undefined;
    registerWindowTab({
      id: "browser", order: 680, key: "b", icon: "◫", slot: false, label: () => app.T("hosted.browser.tab"),
      when: () => app.S.host?.mode === "hosted" && !!browser,
      render(body) { if (browser) browserWindow(app, body, browser); },
    });
    const pill = document.createElement("button");
    pill.className = "hosted-pill";
    pill.hidden = true;
    pill.addEventListener("click", () => app.ui.openPanel("keep"));
    document.body.append(pill);

    const draw = () => {
      if (!lease || lease.mode !== "hosted") { pill.hidden = true; return; }
      pill.hidden = false;
      pill.textContent = "";
      if (lease.tier === "paid") { pill.dataset.tier = "paid"; pill.append(app.ui.el("span", "", app.T("hosted.pill.paid"))); return; }
      pill.dataset.tier = "free";
      const left = lease.endsAt ? leftText(Date.parse(lease.endsAt) - Date.now()) : "";
      pill.append(app.ui.el("span", "", left ? app.T("hosted.pill.free", { left }) : ""), app.ui.el("b", "", app.T("hosted.pill.keep")));
    };

    // The lease every 30 s (the end can move: a payment, a hold while the payment page is open); the pill every 1 s.
    // Its own timer: the shared polls start after the boot steps (a film may hold them), the pill must not wait.
    setInterval(async () => {
      if (app.S.host?.mode !== "hosted") return;
      if (Date.now() - at > 30_000) {
        at = Date.now();
        const was = lease?.tier;
        try { lease = await app.api.call("/api/host"); } catch { /* keep the last */ }
        if (browser === undefined) { try { browser = (await app.api.call("/api/host/browser")).ui ?? null; } catch { /* next time */ } }
        // Just paid: the world moves to its new machine (a restart of a minute).
        if (was === "free" && lease?.tier === "paid") app.ui.toast(app.T("hosted.back.kept"));
      }
      draw();
    }, 1000);

    registerPanel("keep", (box) => keepPanel(app, box, () => lease, () => {
      if (!paywallSent) { paywallSent = true; app.api.call("/api/host/events", { method: "POST", body: JSON.stringify({ type: "paywall" }) }).catch(() => {}); }
    }));

  },
};

async function keepPanel(app: App, box: HTMLElement, lease: () => Lease | null, opened: () => void) {
  const l = lease();
  box.append(app.ui.el("h2", "", app.T("hosted.panel.title")));
  if (l?.tier === "paid") { box.append(app.ui.el("p", "gloss", app.T("hosted.panel.paid"))); return; }
  opened();
  const left = l?.endsAt ? leftText(Date.parse(l.endsAt) - Date.now()) : "—";
  box.append(app.ui.el("p", "gloss", app.T("hosted.panel.gloss", { left })));
  const list = app.ui.el("div", "hosted-plans");
  box.append(list);
  let plans: PlanView[] = [];
  try { plans = (await app.api.call("/api/host/plans")).plans ?? []; } catch { /* none */ }
  if (!plans.length) { list.append(app.ui.el("p", "gloss", app.T("hosted.panel.none"))); return; }
  const note = app.ui.el("p", "gloss hosted-note");
  for (const p of plans) {
    const card = app.ui.el("div", "hosted-plan");
    card.dataset.plan = p.id;
    card.append(
      app.ui.el("h3", "", app.L(p.label)),
      app.ui.el("p", "hosted-price", app.T("hosted.panel.month", { price: priceText(p.priceMonthly, p.currency, app.S.lang) })),
      app.ui.el("p", "", app.L(p.explains)),
      app.ui.el("p", "gloss", app.T("hosted.panel.size", { cpu: p.cpu, mem: Math.round(p.memMb / 1024), disk: p.diskGb })),
      app.ui.button(app.T("hosted.panel.choose"), "btn primary", async b => {
        b.disabled = true; note.textContent = app.T("hosted.panel.opening");
        try {
          const r = await app.api.call("/api/host/checkout", { method: "POST", body: JSON.stringify({ plan: p.id }) });
          if (typeof r?.url !== "string") throw new Error(r?.error ?? "?");
          location.assign(r.url);
        } catch (e) { b.disabled = false; note.textContent = app.T("hosted.panel.error", { why: (e as Error).message }); }
      }),
    );
    list.append(card);
  }
  box.append(note);
}

/** Shortcuts to the sign-in pages players use most; any https address works too. */
export const BROWSER_SITES: { id: string; url: string }[] = [
  { id: "google", url: "https://accounts.google.com/" },
  { id: "remarkable", url: "https://my.remarkable.com/" },
  { id: "github", url: "https://github.com/login" },
];
/** The live view (noVNC, same origin): scaled to the window, reconnects by itself. */
export const browserView = (ui: string) => `${ui}vnc.html?autoconnect=true&reconnect=true&resize=scale&show_dot=true&path=${encodeURIComponent(ui.replace(/^\//, "") + "websockify")}`;

function browserWindow(app: App, body: HTMLElement, ui: string) {
  const col = app.ui.el("div", "col wide hosted-browser");
  body.append(col);
  col.append(app.ui.el("h2", "", app.T("hosted.browser.title")), app.ui.el("p", "gloss", app.T("hosted.browser.gloss")));
  const note = app.ui.el("p", "gloss hosted-note");
  const open = async (url: string) => {
    note.textContent = app.T("hosted.browser.opening");
    try {
      const r = await app.api.call("/api/host/browser/open", { method: "POST", body: JSON.stringify({ url }) });
      note.textContent = r?.ok ? "" : app.T("hosted.browser.error", { why: r?.error ?? "?" });
    } catch (e) { note.textContent = app.T("hosted.browser.error", { why: (e as Error).message }); }
  };
  const row = app.ui.el("div", "btns");
  for (const s of BROWSER_SITES) row.append(app.ui.button(app.T(`hosted.browser.site.${s.id}`), "btn small", () => open(s.url)));
  const form = app.ui.el("form", "hosted-browser-go") as HTMLFormElement;
  const input = app.ui.el("input") as HTMLInputElement;
  input.type = "url"; input.placeholder = "https://…"; input.autocomplete = "off"; input.setAttribute("aria-label", app.T("hosted.browser.address"));
  form.append(input, app.ui.button(app.T("hosted.browser.go"), "btn small", () => form.requestSubmit()));
  form.onsubmit = e => { e.preventDefault(); if (input.value.trim()) open(input.value.trim()); };
  row.append(form);
  col.append(row, note);
  const f = app.ui.el("iframe", "hosted-browser-view") as HTMLIFrameElement;
  f.src = browserView(ui);
  f.title = app.T("hosted.browser.title");
  f.allow = "clipboard-read; clipboard-write";
  col.append(f, app.ui.el("small", "gloss", app.T("hosted.browser.safe")));
}
