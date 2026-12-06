// Executor runtime.read: shows the player a short summary read from the runtime (its update status, three notes of
// its memory), in one click (card "none": it changes nothing), through the adapter's helper `read` (alta-runtime §4).

import { routed } from "../runtimes/route.mjs";

export default routed("runtime.read", "read", a => ({ what: a.what }));
