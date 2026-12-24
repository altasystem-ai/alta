# briefing (module briefing)

Morning and bedtime briefs, written by the main agent. Collect inputs, compose, render to an A5 PDF with headless Chrome,
deliver to the owner's tablet (reMarkable by default through the remarkable package, any `deliver` backend through
`BRIEFING_DELIVERY_TARGET`, e.g. the ipad workflow), watch for annotations. Skills `morning-briefing` and
`bedtime-briefing`. Module folder `~/alta_system/alta-os/modules/briefing`.

Owner parts never live here. They come from the owner's core repo (`$ALTA_OS_REPO`):
- the values (timezone, language, journal folder, score log...) are chosen in Alta OS and kept in the chart's release
  record (`~/.local/state/alta/charts/briefing/release.json`), including one on/off value per section
  (`section-sunrise`, `section-weather`, `section-ai-news`, `section-mail-calendar`, `section-git`, `section-plaud`,
  `section-health`); a section turned off is left out of both collects;
- `overlays/briefing/hooks.json`: hook fillers (title, evening-trend, evening-log, passion-status, passion-log,
  evening-routine);
- `overlays/briefing/hooks/<cmd>`: the filler executables; `scripts/install.sh` links each as `~/.local/bin/<cmd>`;
- `overlays/briefing/<skill>.md`: the owner's layout, language and channel for each skill.

Hooks and params run through the Engine's `alta-hook` (`alta-hook run briefing <point>`, `alta-hook param briefing
<name>`); it finds this module's `chart.json` in the modules checkout.

Two automations of the main agent, `morning-brief` and `evening-brief`, run at the times chosen when the chart is
installed (`morning-time`, `evening-time`). Each runs `brief.py start`, which gathers the inputs and what the agent
remembers (its `MEMORY.md` and its notes of yesterday and today: a scheduled run is not given them by itself); the
agent writes the page, a summary and the spoken text; `brief.py finish` renders and delivers the page, makes and sends
the audio brief, and writes the summary in the agent's notes of the day. A failed audio brief never holds the written
one back, and what is done once in a day is not done twice.

The audio brief is asked for by two values: `audio-channel` (Telegram, WhatsApp, Slack or Discord) and `audio`, its voice.
`openai` speaks with the OpenAI API (`openai-speech.py`, the key of the sign-in `openai`), `local` through `tts-synth.sh`
(local-tts, pointed at local-voice). It goes to the owner's own address on the channel, and to nobody else.

    scripts/install.sh [--dry-run] [--no-skills]   # link commands + owner fillers, copy skills
    scripts/check.sh [--no-selftest]               # read-only
    zsh tests/selftest.sh                          # offline, temp HOME

Needs the module remarkable (rmapi) or ipad, as the briefs go to one or the other, Chrome, claude (connectors). Optional tools: health-watch, people-digest,
plaud. The sunrise line is part of this module (`sunrise.py`, value `sunrise-node`).
