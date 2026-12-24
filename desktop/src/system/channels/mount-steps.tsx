// A channel's steps in an element that is not React's: an install (<alta-setup>, packages/ui) shows the same way to
// connect a channel as its page, with nothing about groups. Returns what takes them away.
import { createRoot } from "react-dom/client";
import type { AltaClient } from "@altasystem/ui-core";
import type { Lang } from "../../i18n/strings";
import { CHANNEL_PAGES } from "./channels";
import { ChannelSteps } from "./ChannelSteps";
import { OWN_STEPS } from "./own-steps";
import "./channels.css";

export function mountChannelSteps(at: HTMLElement, o: { channel: string; client: AltaClient; lang: Lang; demo?: boolean; again?: boolean; onDone(): void }): () => void {
  if (!Object.hasOwn(CHANNEL_PAGES, o.channel)) throw new Error(`no channel ${o.channel}`);
  const Steps = OWN_STEPS[o.channel] ?? ChannelSteps;
  const root = createRoot(at);
  root.render(<Steps channel={o.channel} client={o.client} lang={o.lang} demo={!!o.demo} installOn={!o.demo} again={!!o.again} onDone={o.onDone} />);
  return () => root.unmount();
}
