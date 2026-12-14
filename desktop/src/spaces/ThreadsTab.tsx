// The tab Threads of a space: the threads between its agents (waiting, closed), and one thread open with its turns.
//
// Routes served: `#spaces/<space>/threads` and `#spaces/<space>/threads/<thread id>`
//   (SpacesRoute { view: "space", tab: "threads", thread? }).
// Props (props.ts SpaceProps, and): thread (the id of the thread open), undefined for the list.
//   source.threads(space.id, { state?, n? }) and source.thread(id) read them (GET /api/threads, /api/threads/<id>).
// Words: strings-threads.ts.
import type { SpaceProps } from "./props";
import { t } from "./strings-threads";

export function ThreadsTab({ lang, thread }: SpaceProps & { thread?: string }) {
  return <p className="lead" data-stub="threads" data-thread={thread}>{t(lang, "placeholder")}</p>;
}
