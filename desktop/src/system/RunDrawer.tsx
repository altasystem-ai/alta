// One run of a section of Settings, played alone in a drawer: its plan card, the owner's agreement, then how the run
// ended. Closing reads the section again.
import { useEffect, useRef } from "react";
import { createRunStore, type AltaClient } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { Drawer } from "./Drawer";

export interface DrawerRun { executor: string; args: Record<string, unknown> }

export function RunDrawer({ name, run, title, crumb, close, lang, client, onClose }: {
  name: string; run: DrawerRun; title: string; crumb: string; close: string; lang: Lang; client: AltaClient; onClose(): void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const asked = JSON.stringify(run.args);
  useEffect(() => {
    const at = box.current;
    if (!at) return;
    const store = createRunStore({ client, target: { executor: run.executor, args: JSON.parse(asked) }, auto: true });
    // `brief`: the card's own sentence before the agreement, and whether a failure changed anything.
    const parts = ["alta-plan-card", "alta-run-progress"].map(tag => {
      const el = Object.assign(document.createElement(tag), { lang, store });
      el.setAttribute("density", "brief");
      return el;
    });
    at.replaceChildren(...parts);
    return () => { store.stop(); at.replaceChildren(); };
  }, [run.executor, asked, lang, client]);
  return (
    <Drawer name={name} label={title} crumb={crumb} title={title} onClose={onClose}
      foot={<button type="button" className="sys-primary" data-act={`${name}-done`} onClick={onClose}>{close}</button>}>
      <div ref={box} />
    </Drawer>
  );
}
