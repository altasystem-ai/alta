# Changelog

## 0.2.12 (2026-12-27)
`alta-google send`: a connection cut once the mail was given to Gmail, or an error of Gmail's own, ends with exit 5 (the
mail may have left), as a wait too long does. A caller that sends again after an ordinary failure no longer sends it twice.

## 0.2.11 (2026-12-27)
New command `alta-google client [--json]`: whether Google's sign-in has an OAuth client to use, and where it would come
from (`gog`, `file` or `online`). It writes nothing. On a new Mac the app asks it, so the Google card is open when Alta's
address answers, and says so when it does not. The address is asked under the name `alta-google`.

## 0.2.10 (2026-12-26)
- The chart is written in the short format (`alta.chart/0.2`). The tools are the same.

## 0.2.9 (2026-12-25)
A subject, a sender, an event's title or place written by someone else is always one line: it can no longer pose as a
heading or a line of its own in what an agent reads. `events` says a whole-day event is one, and its last day, not the day after.

## 0.2.8 (2026-12-25)
Documentation only: where the OAuth client comes from when the machine has none, and the exit codes.

## 0.2.7 (2026-12-24)
Sending mail, opt-in: `connect --send` adds the scope `gmail.send` to the same connection (kept on the next `connect`),
`status` reports `gmail_send`, and `alta-google send --to ADDR --subject S [--attach FILE]` sends one mail to one address,
its text on standard input. Exit 4 without the permission, exit 5 when Gmail did not answer in time. The MCP server of
the agents still never sends.

## 0.2.6 (2026-12-22)
Only the account `connect` saved is used: another account that gog holds for the owner's own use is never read in its
place. `disconnect` fails with gog's words, and the account stays connected, when gog cannot forget the token.

## 0.2.5 (2026-12-16)
`connect --search-console` (or `--analytics`) needs no `--email` on a Mac already connected: the address is the one
`connect` saved, else the account gog already holds (a connection made before `account.json` existed). This is what
the sign-in "Allow Search Console on the Google account" runs (executor `connector.connect`, argument `services`).

## 0.2.4 (2026-12-15)
Search Console and Google Analytics (GA4), opt-in and read only, on the same Google connection:
`connect --search-console` (scope `webmasters.readonly`) and `connect --analytics` (`analytics.readonly`), kept on the
next `connect`; `status` reports `search_console` and `analytics` (and probes them with `--live`); read-only commands
for scripts: `searchconsole sites`, `searchconsole query` (with `--scope generative-ai` for the generative AI report),
`analytics properties`, `analytics sources`. Exit 4 when the service was not granted. No write command.

## 0.2.1 (2026-12-02)
A fresh Mac has no OAuth client: `connect` now fetches Alta's Desktop client once from
`https://os.altasystem.ai/api/google-client` (override: `$ALTA_GOOGLE_CLIENT_URL`, https only) into
`~/.config/alta/google/client.json` (600) and hands it to gog. The client never lives in git.

## 0.2.0 (2026-12-02)
Built on gog (openclaw/gogcli) instead of our own OAuth and API code: gog keeps the token in the Keychain and serves the
MCP tools; alta-google keeps the same commands and JSON, adds `connect --email`, `gog-args`, and starts gog read-only
with sending blocked and fetched text marked untrusted. install.sh installs gog with Homebrew.

## 0.1.0 (2026-12-02)
First release: `alta-google` connect/status/disconnect/mail/events/mcp, OAuth loopback + PKCE, Keychain token,
MCP tools (read mail, drafts, read and add events), registration with OpenClaw, Claude Code and Codex.
