// Executor account.add { provider, account? } (RFC 0039 §4): one more account of a mind, signed in in a Terminal window
// and kept by the bound runtime beside the others, through its verb `account.set`; with `account`, that login signed in
// again under its own id (a sign-in that ended). The card, the argv and the texts are the
// adapter's. Capability `setup`, plan card, agreement. Undo: none (account.remove takes it out).

import { routed } from "../runtimes/route.mjs";

export default routed("account.add", "account.set", a => ({ state: "add", provider: a.provider, ...(a.account ? { account: a.account } : {}) }));
