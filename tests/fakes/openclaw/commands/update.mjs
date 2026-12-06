// Fake `openclaw update status --json`, in the shape of OpenClaw 2026.12.2 (read on the owner's Mac). Any other `update`
// command is refused: the game never updates OpenClaw. FAKE_OPENCLAW_UPDATE_LATEST: a newer version is available.
export default async ({ argv, env }) => {
  if (argv[0] !== "status") return { code: 2, stderr: "only `update status` is faked\n" };
  const latest = env.FAKE_OPENCLAW_UPDATE_LATEST ?? null;
  const j = {
    update: { root: "/fake/openclaw", installKind: "package", packageManager: "npm", registry: { latestVersion: latest ?? "2026.12.2", tag: "latest" } },
    channel: { value: "stable", source: "default", label: "stable (default)", config: null },
    availability: { available: !!latest, hasGitUpdate: false, hasRegistryUpdate: !!latest, latestVersion: latest, gitBehind: null },
    serviceDefinition: { drift: [], warnings: [] }, recoverySets: [],
  };
  return { stdout: (argv.includes("--json") ? JSON.stringify(j) : `Channel: stable\nUp to date\n`) + "\n" };
};
