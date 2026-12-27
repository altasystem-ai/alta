// When an agent's program says it could not reach its service (the Internet is cut, the service does not answer), read in
// the words it says. Nothing of the work went wrong: it can be asked again a little later.

const WAIT_MS = 5 * 60_000;
const UNREACHED = /can(?:no|')t reach the api|unable to connect to (?:the )?api|api error[^\n]{0,40}\bconnection (?:error|refused|reset)|\b(?:ENOTFOUND|EAI_AGAIN|ENETUNREACH|ENETDOWN|EHOSTUNREACH)\b/i;

/** The time to try again (ISO, five minutes later) when `said` is that the service could not be reached; else null. */
export function unreachedUntil(said, now = Date.now()) {
  return UNREACHED.test(String(said ?? "").slice(0, 2000).replace(/\u2019/g, "'")) ? new Date(now + WAIT_MS).toISOString() : null;
}
