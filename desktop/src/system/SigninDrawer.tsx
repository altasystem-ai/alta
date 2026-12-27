// A sign-in played alone, from System's lists (RFC 0038 §5): Connect on an account not connected, Renew on a sign-in
// that is. The document's `renew` names the sign-in's own action, the one the install's step runs, so no chart is
// involved: an account's tool (`signin.cli`) is the UI library's <alta-signin> (its link, its code, its token field,
// its proof); any other action (a connector's access, a site in the agent's browser) its plan card, the run and its
// progress. What the action needs typed (a Google account's address) is on its card (`asks`): its fields come above the
// card, which follows them. Nothing runs before the owner agrees on the card. Closing reads the sign-ins again and the page reloads.
import { useEffect, useRef } from "react";
import { createRunStore, type AltaClient, type SystemSource, type Text } from "@altasystem/ui-core";
import type { SigninPlace } from "./signin-proof";
import { textIn, type Lang } from "../i18n/strings";
import { Drawer } from "./Drawer";
import { proveSignin } from "./signin-proof";
import { t } from "./strings-accounts";

export interface SigninOpen {
  use: string; args: Record<string, unknown>; title: Text; renew: boolean;
  /** Where the sign-in is in the machine's document: its connection, and the sign-in of that connection. */
  at?: SigninPlace;
}


/** A pause in the typing: the card is planned again with what was typed. */
const PLAN_AFTER_TYPING_MS = 600;

type El = HTMLElement & Record<string, unknown>;

export function SigninDrawer({ open, lang, client, source, onClose }: { open: SigninOpen; lang: Lang; client: AltaClient; source?: SystemSource; onClose(): void }) {
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify([open.use, open.args]);
  const place = open.at;
  useEffect(() => {
    const at = box.current;
    if (!at) return;
    const [use, args] = JSON.parse(key) as [string, Record<string, unknown>];
    const make = (tag: string, part: string) => { const e = document.createElement(tag) as El; e.dataset.part = part; e.setAttribute("lang", lang); return e; };
    if (use === "signin.cli" && typeof args.tool === "string") {
      const s = make("alta-signin", "signin");
      s.setAttribute("tool", args.tool);
      if (typeof args.flow === "string") s.setAttribute("flow", args.flow);
      if (typeof args.hosts === "string") s.setAttribute("hosts", args.hosts);
      if (source) s.prove = () => proveSignin(source, place);
      at.replaceChildren(s);
      return () => { at.replaceChildren(); };
    }
    const store = createRunStore({ client, target: { executor: use, args }, auto: true, ...(source ? { prove: () => proveSignin(source, place) } : {}) });
    const card = make("alta-plan-card", "plan");
    card.setAttribute("no-title", "");
    const progress = make("alta-run-progress", "progress");
    for (const e of [card, progress]) e.store = store;
    at.replaceChildren(card, progress);
    let form: El | undefined, valid = false, timer: ReturnType<typeof setTimeout> | undefined;
    const plan = (wait: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!valid) return;
        if (store.get().state === "planning") { plan(300); return; } // the values of the plan going are older
        store.send({ type: "plan" });
      }, wait);
    };
    const off = store.subscribe(s => {
      const asks = s.active === "main" ? s.plan?.card.asks : undefined;
      if (form || !asks?.length) return;
      form = make("alta-values-form", "values");
      form.setAttribute("submit", "none");
      form.schema = asks;
      const values = (e: Event) => store.send({ type: "values", values: (e as CustomEvent<{ values: Record<string, unknown> }>).detail.values });
      form.addEventListener("alta-values-valid", e => { valid = (e as CustomEvent<{ valid: boolean }>).detail.valid; });
      form.addEventListener("alta-values-change", e => { values(e); plan(PLAN_AFTER_TYPING_MS); });
      form.addEventListener("alta-values-submit", e => { values(e); valid = true; plan(0); });
      card.form = form;
      at.prepend(form);
      (card as unknown as { requestRender(): void }).requestRender();
    });
    return () => { clearTimeout(timer); off(); store.stop(); at.replaceChildren(); };
  }, [key, lang, client, source, place?.connection, place?.signin]);
  const title = t(lang, open.renew ? "signin.renew" : "signin.connect", { title: textIn(open.title, lang) });
  return (
    <Drawer name="signin" label={title} crumb={t(lang, "signin.crumb")} title={title} onClose={onClose}
      foot={<button type="button" className="sys-primary" data-act="signin-done" onClick={onClose}>{t(lang, "signin.done")}</button>}>
      <div className="sys-signin" ref={box} />
    </Drawer>
  );
}
