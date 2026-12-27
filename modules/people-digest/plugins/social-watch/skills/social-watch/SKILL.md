---
name: social-watch
description: Before the morning brief, or when the owner asks for news of close ones on Facebook, Instagram or X: read their recent posts in the signed-in browser, read only, and store what was seen for the people digest.
---

# Social watch (module people-digest)

Reads what the people of the owner's watch list posted on Instagram, X and Facebook, in the browser bound to the chart
(`~/.local/bin/alta-hook need people-digest browser`: `owner-chrome` is the owner's own Chrome, `agent-chrome` the
agent's dedicated Chrome), where the owner signed in once. Empty answer: no browser is bound; record `skipped` for each
network and stop.

## Rules
- Read only. Never post, like, comment, follow, react, answer a message or accept a request. Never open a private
  conversation. Never type a password: a network that asks for a sign-in is `logged_out`.
- At most 30 profiles a run, about 2 s between pages. A captcha or a block: `unavailable` for that network, stop there.
- What is seen stays in the people-digest cache (private files). Never into memory, MEMORY.md or a shared surface.

## Procedure
1. `~/.local/bin/people-digest.py --social-targets` prints JSON: the handles per network and whether to read stories.
2. For each network with handles, in the bound browser:
   - open each handle's profile; collect the posts of the last 48 h (and the stories when the flag is on): time,
     address, the text (one or two lines), kind (`post`, `story`, `life-event`);
   - `~/.local/bin/people-digest.py --social-add <network> <handle> < items.json`, `items.json` being
     `[{"t": "<ISO time>", "url": "...", "text": "...", "kind": "post"}]` (an empty list when nothing new);
   - Facebook only: the birthdays of the day (facebook.com/events/birthdays) as
     `people-digest.py --social-birthdays facebook < names.json` (`["Name", ...]`).
3. Each network ends with `people-digest.py --social-status <network> ok|logged_out|unavailable|skipped [--note TEXT]`.
4. Then `~/.local/bin/people-digest.py --social --print-brief` prints the "## Brief" block the morning brief includes.
