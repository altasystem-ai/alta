// Executor account.remove { provider, account } (RFC 0039 §4): one account of a mind signed out of the bound runtime
// and forgotten, through its verb `account.set`; the other accounts stay. Undo: none (account.add signs one in again).

import { routed } from "../runtimes/route.mjs";

export default routed("account.remove", "account.set", a => ({ state: "remove", provider: a.provider, account: a.account }));
