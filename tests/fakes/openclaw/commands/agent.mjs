// openclaw agent --agent X (--message-file - | --message T) --json : answers like an agent.
// FAKE_OPENCLAW_REPLY sets the reply ("{agent}", "{chars}" and "{session}" are replaced; --session-key, else main).

export default async ({ argv, stdin, env }) => {
  const at = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  const agent = at("--agent");
  const text = at("--message-file") === "-" ? stdin : at("--message") ?? "";
  if (!agent || !text.trim()) return { code: 2, stderr: "agent and message needed\n" };
  const timeout = at("--timeout");
  if (timeout !== undefined && !/^\d+$/.test(timeout)) return { code: 2, stderr: "--timeout takes seconds\n" };
  // FAKE_OPENCLAW_AGENT_EXIT: the exit code to answer with (75: the turn ended while its subagents still run).
  if (env.FAKE_OPENCLAW_AGENT_EXIT) return { code: Number(env.FAKE_OPENCLAW_AGENT_EXIT), stdout: JSON.stringify({ result: { payloads: [{ text: "still working" }] } }) + "\n" };
  const reply = (env.FAKE_OPENCLAW_REPLY ?? "{agent} heard you ({chars} characters).").replace("{agent}", agent).replace("{chars}", String(text.length)).replace("{session}", at("--session-key") ?? "main");
  return { stdout: argv.includes("--json") ? JSON.stringify({ reply, agent }) + "\n" : reply + "\n" };
};
