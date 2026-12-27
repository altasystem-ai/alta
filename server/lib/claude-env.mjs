// What Claude Code is given of the server's environment, wherever the server starts it (a flow's agent, a judgment).

/**
 * The environment Claude Code is started with (alta-flow §5.1): what it needs to reach its model, and nothing else of
 * the engine's. A service's secret, a token of the machine or a cloud key the engine holds never reaches an agent (nor
 * its shell). Kept: the system's few (PATH, HOME, LANG, …), the proxy and certificate ones, every ANTHROPIC_* and
 * CLAUDE_*, the cloud's own when Claude Code is set to go through it (AWS_* for Bedrock, GOOGLE_* and CLOUD_ML_* for
 * Vertex), and the names the owner lists in ALTA_FLOW_AGENT_ENV (comma-separated).
 */
export function claudeEnv(from = process.env) {
  const base = new Set(["PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "TERM", "TZ", "TMPDIR",
    "HTTPS_PROXY", "HTTP_PROXY", "NO_PROXY", "https_proxy", "http_proxy", "no_proxy", "NODE_EXTRA_CA_CERTS", "SSL_CERT_FILE"]);
  const extra = new Set(String(from.ALTA_FLOW_AGENT_ENV ?? "").split(",").map(x => x.trim()).filter(Boolean));
  // Claude Code's own settings, a closed list: its login, its provider and its limits. Never those of a Claude Code
  // session the engine was started from (its ids, its account, its tokens, its many internal switches).
  const claude = new Set(["CLAUDE_CONFIG_DIR", "CLAUDE_CODE_OAUTH_TOKEN", "CLAUDE_CODE_USE_BEDROCK", "CLAUDE_CODE_USE_VERTEX",
    "CLAUDE_CODE_USE_FOUNDRY", "CLAUDE_CODE_SKIP_BEDROCK_AUTH", "CLAUDE_CODE_SKIP_VERTEX_AUTH", "CLAUDE_CODE_SKIP_FOUNDRY_AUTH",
    "CLAUDE_CODE_MAX_OUTPUT_TOKENS", "CLAUDE_CODE_API_KEY_HELPER_TTL_MS", "CLAUDE_CODE_CLIENT_CERT", "CLAUDE_CODE_CLIENT_KEY",
    "CLAUDE_CODE_CLIENT_KEY_PASSPHRASE", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC", "CLAUDE_CODE_SUBAGENT_MODEL"]);
  const keep = k => base.has(k) || extra.has(k) || /^ANTHROPIC_/.test(k) || claude.has(k) || /^(LC|XDG)_/.test(k)
    || (!!from.CLAUDE_CODE_USE_BEDROCK && /^AWS_/.test(k)) || (!!from.CLAUDE_CODE_USE_VERTEX && /^(GOOGLE|CLOUD_ML|VERTEX)_/.test(k));
  return Object.fromEntries(Object.entries(from).filter(([k, v]) => v !== undefined && keep(k)));
}
