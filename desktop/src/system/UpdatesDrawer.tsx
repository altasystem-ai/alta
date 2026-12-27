// The new versions of macOS held, or left to macOS (executor `mac.updates`), played alone in a drawer: its plan card,
// the owner's agreement, then macOS's own window for the password, and how the run ended. Closing reads the state again.
import { useEffect, useRef } from "react";
import { createRunStore, type AltaClient } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { Drawer } from "./Drawer";
import { restartWords as t } from "./strings-restart";

export function UpdatesDrawer({ versions, lang, client, onClose }: { versions: "auto" | "held"; lang: Lang; client: AltaClient; onClose(): void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const at = box.current;
    if (!at) return;
    const store = createRunStore({ client, target: { executor: "mac.updates", args: { versions } }, auto: true });
    // `brief`: the card's own sentence before the agreement (the password, the way back), and whether a failure changed anything.
    const parts = ["alta-plan-card", "alta-run-progress"].map(tag => {
      const el = Object.assign(document.createElement(tag), { lang, store });
      el.setAttribute("density", "brief");
      return el;
    });
    at.replaceChildren(...parts);
    return () => { store.stop(); at.replaceChildren(); };
  }, [versions, lang, client]);
  return (
    <Drawer name="updates" label={t(lang, "updates")} crumb={t(lang, "crumb")} title={t(lang, "updates")} onClose={onClose}
      foot={<button type="button" className="sys-primary" data-act="updates-done" onClick={onClose}>{t(lang, "close")}</button>}>
      <div ref={box} />
    </Drawer>
  );
}
