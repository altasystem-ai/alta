// Where to talk with the agents of a chart: each one's own place on its channel (a topic, a group, a channel), or the way
// to give it one. The words are the machine's own (the steps `place-<agent>` of the chart's install plan).
import { useEffect, useState } from "react";
import { planUid } from "@alta/core/charts/plan-uid";
import { placesOf, textOf, type AltaClient } from "@altasystem/ui-core";
import { installKey } from "../journey/session";
import type { Lang } from "../i18n/strings";

/** A machine that does not answer yet (busy right after an install) is asked again this often, this many times. */
const AGAIN_MS = 5000, TRIES = 12;

export function Places({ client, chart, lang }: { client: AltaClient; chart: string; lang: Lang }) {
  const [places, setPlaces] = useState<ReturnType<typeof placesOf>>([]);
  useEffect(() => {
    let gone = false;
    let again: ReturnType<typeof setTimeout> | undefined;
    // Only the proofs of this chart are waited for: the page says where to write as soon as they are read.
    const read = (tries: number) => {
      client.game(true, [installKey(chart)], [planUid(chart)]).then(
        g => { if (!gone) setPlaces(placesOf(g, chart)); },
        () => { if (!gone && tries > 1) again = setTimeout(() => read(tries - 1), AGAIN_MS); });
    };
    read(TRIES);
    return () => { gone = true; clearTimeout(again); };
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
