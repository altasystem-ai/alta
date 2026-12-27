// Test executor (tests/runs.test.ts) under the id channel.connect: writes nothing. It holds the runtime for a moment,
// then waits for a person (WhatsApp: a code to scan, at most 5 seconds), then holds the runtime again. The others end
// at once.

const wait = (ms, signal) => new Promise(ok => {
  const t = setTimeout(ok, ms);
  signal.addEventListener("abort", () => { clearTimeout(t); ok(undefined); }, { once: true });
});

export default {
  id: "channel.connect",
  validate() { return []; },
  plan(a) { return { title: { en: `Connect ${a.channel}`, fr: `Connecter ${a.channel}` } }; },
  async run(a, { signal, log, person }) {
    await wait(30, signal);
    if (a.channel === "whatsapp") await person(() => { log("waiting for the scan"); return wait(5000, signal); });
    log("written");
    return { ok: true };
  },
};
