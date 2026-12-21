// Executor account.order { provider, order } (RFC 0039 §4): the order the bound runtime uses a mind's accounts in,
// through its verb `account.set`, kept too in the machine's accounts file (server/lib/accounts-file.mjs), so the page
// lists them in that order. Undo: none (the order is set again).

import { routed } from "../runtimes/route.mjs";
import { writeAccountsOrder } from "../lib/accounts-file.mjs";

const base = routed("account.order", "account.set", a => ({ state: "order", provider: a.provider, order: a.order }));
export default {
  ...base,
  async run(a, ctx = {}) {
    const r = await base.run(a, ctx);
    if (r?.ok) writeAccountsOrder(a.provider, a.order.split(","));
    return r;
  },
};
