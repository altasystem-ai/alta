// A channel's steps in an element that is not React's: an install (<alta-setup>, packages/ui) shows the same way to
// connect a channel as its page, with nothing about groups. Returns what says them in another language and what takes
// them away.
import { createRoot } from "react-dom/client";
import type { AltaClient } from "@altasystem/ui-core";
import type { Lang } from "../../i18n/strings";
import { CHANNEL_PAGES } from "./channels";
import { ChannelSteps } from "./ChannelSteps";
import { OWN_STEPS } from "./own-steps";
import "./channels.css";

export function mountChannelSteps(at: HTMLElement, o: { channel: string; client: AltaClient; lang: string; demo?: boolean; again?: boolean; onDone(): void }): { lang(l: string): void; remove(): void } {
  if (!Object.hasOwn(CHANNEL_PAGES, o.channel)) throw new Error(`no channel ${o.channel}`);
  const Steps = OWN_STEPS[o.channel] ?? ChannelSteps;
  const root = createRoot(at);
  const show = (lang: string) => root.render(<Steps channel={o.channel} client={o.client} lang={(lang === "fr" ? "fr" : "en") satisfies Lang} demo={!!o.demo} installOn={!o.demo} again={!!o.again} onDone={o.onDone} />);
  show(o.lang);
  // Taken away after the press that ended them is over: React does not unmount a tree it is still answering.
  return { lang: show, remove: () => queueMicrotask(() => root.unmount()) };
}
