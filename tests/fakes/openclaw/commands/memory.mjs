// Fake `openclaw memory search` (OpenClaw 2026.12.2, docs/cli/memory.md): `--json` answers `{ results: [{ path, score,
// snippet }] }`. Like the owner's Mac (several agents), a search without `--agent` fails with `{ ok: false, error }`.
// FAKE_OPENCLAW_MEMORY: the results (JSON array); default three short notes.
const DEFAULT = [
  { path: "memory/2026-12-01.md", score: 0.82, snippet: "Prefers short morning briefs, in French." },
  { path: "memory/2026-12-02.md", score: 0.77, snippet: "Works on the game in the evening." },
  { path: "MEMORY.md", score: 0.71, snippet: "Likes quiet evenings." },
];
const opt = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

export default async ({ argv, env }) => {
  if (argv[0] !== "search") return { code: 2, stderr: "only `memory search` is faked\n" };
  if (!opt(argv, "--agent")) return { code: 1, stdout: JSON.stringify({ ok: false, error: { type: "cli_error", message: "Multiple agents are configured, but memory search has no explicit owner. Pass agent." } }) + "\n" };
  const max = Number(opt(argv, "--max-results") ?? 10);
  const results = (env.FAKE_OPENCLAW_MEMORY ? JSON.parse(env.FAKE_OPENCLAW_MEMORY) : DEFAULT).slice(0, max);
  return { stdout: (argv.includes("--json") ? JSON.stringify({ results }) : results.map(r => r.snippet).join("\n")) + "\n" };
};
