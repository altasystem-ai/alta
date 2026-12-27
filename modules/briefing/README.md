# briefing (module briefing)

Morning and evening briefs, written by the main agent. Alta gathers the inputs, the agent writes the sections, Alta lays
them out as A5 pages (`alta-output`) and delivers them where the owner reads (value `delivery-target`: the reMarkable, the
iPad or an email address, each by the `deliver` backend of its module), then the handwritten replies are read. Skills
`morning-briefing` and `bedtime-briefing`. Module folder `~/alta_system/alta-os/modules/briefing`.

What a brief may hold is the chart's `output` (`chart.json`): 23 sections, each of a block type, and what each edition holds
by default. What the owner wants in theirs, its order, title, language, length and tone, and sections of their own, is
settled in a conversation with the main agent (`personalize/about.md`) and kept in
`~/.local/share/alta/preferences/briefing.md`. A section left out is not gathered either. `brief.css` is the look of the
page. The previews are made from `previews/src/` by `scripts/chart-previews.mjs`.

Owner parts never live here. They come from the owner's core repo (`$ALTA_OS_REPO`):
- the values (where it is delivered, the folder, the hours, the voice...) are chosen in Alta OS and kept in the chart's
  release record (`~/.local/state/alta/charts/briefing/release.json`);
- `overlays/briefing/hooks.json`: hook fillers (title, evening-trend, evening-log, passion-status, passion-log,
  evening-routine);
- `overlays/briefing/hooks/<cmd>`: the filler executables; `scripts/install.sh` links each as `~/.local/bin/<cmd>`.

Hooks and params run through the Engine's `alta-hook` (`alta-hook run briefing <point>`, `alta-hook param briefing
<name>`); it finds this module's `chart.json` in the modules checkout.

Two automations of the main agent, `morning-brief` and `evening-brief`, run at the times chosen when the chart is
installed (`morning-time`, `evening-time`). Each runs `brief.py start`, which gathers the inputs and what the agent
remembers (its `MEMORY.md` and its notes of yesterday and today: a scheduled run is not given them by itself); the agent
writes one file, the sections as data; `brief.py finish` has the page made and delivers it, makes and sends the audio brief,
and writes what the brief held in the agent's notes of the day. A failed audio brief never holds the written one back, and
what is done once in a day is not done twice. A brief too long is cut in the order of `output.cut`; what Alta refuses goes
back to the agent to be corrected, twice at most, then the brief is delivered with what is right in it.

While the owner is away (values `away-from` and `away-until`, both days included), the morning brief is the edition `away`:
no news, no agenda, no digest of the mail, no audio. `away-collect.sh` gathers three days of mail, and WhatsApp when the owner gave
access to it, and the section `outside` tells only what the rule of `away-rule.md` lets through: what they would regret, a month later, not to have known. In the evening there is
no brief; when `partner-name` and `partner-telegram` (a username) are given, one message on business matters goes to that person,
who says whether the owner must be told, and the morning reads the answer. A message of theirs that starts with `brief` is shown as it is in the next morning brief. It goes to one topic of a Telegram group the two share,
by a bot no agent listens to: BotFather makes it, `partner.py connect` keeps its token in the system's secret store, it is made an
administrator of the group (topics on), then the owner writes `/start` there. `partner.py status` says what is ready. The usual briefs come back by themselves.

The audio brief is asked for by two values: `audio-channel` (Telegram, WhatsApp, Slack or Discord) and `audio`, its voice.
`alta-say` of the engine speaks: `openai` and `elevenlabs` with the API of that service (the key of the sign-in of the
same name), `local` through `tts-synth.sh` (local-tts, pointed at local-voice). It goes to the owner's own address on the channel, and to nobody else.

    scripts/install.sh [--dry-run] [--no-skills]   # link commands + owner fillers, copy skills
    scripts/check.sh [--no-selftest]               # read-only
    zsh tests/selftest.sh                          # offline, temp HOME

Needs the module remarkable (rmapi), ipad or email, where the briefs go, Chrome, claude (connectors). Optional tools: health-watch, people-digest,
plaud (the official command, signed in: `plaud-recent.py` lists the recent recordings; when Plaud fails or has none, the
brief says nothing of it and the reason is in `~/.local/share/briefing/hooks.log`). What a program answers goes in the inputs only when it
succeeded; its complaints stay in `errors.log` beside them. The sunrise line is part of this module (`sunrise.py`, value `sunrise-node`).
