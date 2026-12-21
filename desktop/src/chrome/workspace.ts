// The workspace shown: the one the owner picked at the foot of the left bar (WorkspacePicker.tsx). Every page that
// works in one workspace takes it from here (Charts adds a chart of workspace scope to it, without asking which).
// It is kept in this window's storage, follows the address when the address names a workspace (`#spaces/<id>…`, `#sessions…?space=<id>`), and
// is always one of the machine's document's spaces (`spaces[]` of alta.system/1): the first, `default`, when the one
// kept is gone or none is kept yet.
import { useEffect, useState } from "react";
import { sessionsRouteOf, spacesRouteOf } from "./pages";

const KEY = "alta-os.space";
/** Sent on window to open the picker from a page (Charts' "Change"). */
export const PICK_SPACE = "alta-os:pick-space";

export interface SpaceItem { id: string; title: string }

/** The workspace an address names, if any. */
export function spaceOfHash(hash: string): string | undefined {
  const r = spacesRouteOf(hash);
  return r && r.view !== "list" ? r.space : sessionsRouteOf(hash)?.space;
}

/** The workspace shown among the machine's: the one kept when it still exists, else the first. */
export function currentOf<S extends SpaceItem>(spaces: readonly S[], kept: string | null | undefined): S | undefined {
  return spaces.find(s => s.id === kept) ?? spaces[0];
}

const read = (): string | null => { try { return globalThis.localStorage?.getItem(KEY) ?? null; } catch { return null; } };
const keep = (id: string) => { try { globalThis.localStorage?.setItem(KEY, id); } catch { /* storage off: the window keeps it */ } };

/** The workspace shown, the address first: opening a workspace makes it the one shown. */
export function keptSpace(hash = typeof location === "undefined" ? "" : location.hash): string | null {
  const named = spaceOfHash(hash);
  if (named) keep(named);
  return named ?? read();
}

/** The workspace shown among `spaces` (undefined while they are not read), kept as the address changes. */
export function useCurrentSpace<S extends SpaceItem>(spaces: readonly S[] | undefined): S | undefined {
  const [kept, setKept] = useState(() => keptSpace());
  useEffect(() => {
    const on = () => setKept(keptSpace());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return spaces ? currentOf(spaces, kept) : undefined;
}
