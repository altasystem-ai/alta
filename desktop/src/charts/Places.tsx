// Where to talk with the agents of a chart: each one's own place on its channel (a topic, a group, a channel), or the way
// to give it one. The words are the machine's own (the steps `place-<agent>` of the chart's install plan).
import { useEffect, useState } from "react";
import { placesOf, textOf, type AltaClient } from "@altasystem/ui-core";
import { installKey } from "../journey/session";
import type { Lang } from "../i18n/strings";

export function Places({ client, chart, lang }: { client: AltaClient; chart: string; lang: Lang }) {
  const [places, setPlaces] = useState<ReturnType<typeof placesOf>>([]);
  useEffect(() => {
    let gone = false;
    client.game(true, [installKey(chart)]).then(g => { if (!gone) setPlaces(placesOf(g, chart)); }, () => { /* not read: nothing said */ });
    return () => { gone = true; };
  }, [client, chart]);
  if (!places.length) return null;
  return (
    <div data-part="places">
      {places.map(p => (p.done
        ? <p key={p.step} className="notice" role="note">{textOf(p.hint, lang)}</p>
        : <p key={p.step}><a className="link" href={`#setup/${chart}/${p.step}`}>{textOf(p.title, lang)}</a></p>))}
    </div>
  );
}
