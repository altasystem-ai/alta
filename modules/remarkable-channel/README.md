# remarkable-channel (module)

Writing to the agents by hand on the reMarkable, and reading their answers on it.

- The folder `Alta` of the tablet is the channel, with one subfolder per agent. A page written in the subfolder of an
  agent goes to that agent; a page written directly in `Alta` goes to the main agent. A notebook is a conversation.
- `@name` anywhere on the page sends that message to another agent, whatever the folder.
- A first line `Agent: name` sets the agent of the whole notebook.
- The answer arrives in the same folder, as a new document named `Answer <date> - <notebook>`. Its words follow the language of the page. The end of its last page
  and the ruled pages after it are for writing: what is written there goes on with the same agent.

- `#ici` (or `#here`) on a page turns the notebook into a conversation: from then on, the answers are written in the notebook
  itself, in blue handwriting under the last line, or on a new page right after when there is no room left. Write under the
  answer, close the notebook, and the next one comes the same way. `#pdf` goes back to answers in documents of their own.

Nothing outside that folder is ever downloaded. What was in it before the install is not taken for a message; ink added to it
later is. A notebook without the tag is never written to.

**Writing in a notebook** is safe when it is closed on the tablet. It is fetched again and saved
(`<data_dir>/backups/<date>/`) before each writing, its strokes are kept as they are, and nothing is written when it
changed in the meantime: the next round starts from its new state. After three failures, the answer comes as a document. Open again before the answer came, the notebook can end up in two copies.

**When is a page finished?** The tablet sends a page to its cloud when the document is closed. Once nothing new has come
from it for 90 seconds (`quiet_seconds`), it is read, and answered. More ink later is a new message.

## What runs

`~/.local/bin/remarkable-channel tick`, every 30 seconds, from the LaunchAgent `ai.altasystem.remarkable-channel` (log:
`~/Library/Logs/alta-remarkable-channel.log`). A round with nothing new makes one small call to the cloud. Each page is
drawn as an image, read by the main agent in a session of its own (words only), then sent to its agent, whose answer is
laid out as a PDF.

Each step is kept in `~/.local/share/remarkable-channel` (mode 700) before the next one: after a power cut, a restart or a
lost connection, the next round goes on where it stopped, and an answer already made is neither asked nor sent twice. A step
that fails is tried again after 1, 2, 5, 10, then every 20 minutes. After four failures, a note on the tablet says that the
page was received.

`remarkable-channel status` says what waits, when the last round went well, and the last error.

## Settings

The key `channel` of `~/.config/remarkable/config.json`, all optional:

```json
{ "channel": { "folder": "/Alta", "quiet_seconds": 90, "agents": ["ideation"] } }
```

`agents`: the ids of the agents that get a folder. Without it, every agent but the main one and the four that keep the
machine (operator, reviewer, guardian, architect). A new agent gets its folder within ten minutes. A folder renamed on the
tablet stays its agent's; one deleted there is not made again.

## Limits

- The tablet needs Wi-Fi, and its cloud sync turned on.
- A notebook written to with `#ici` is replaced in one step, and only when nothing changed in the cloud since it was read:
  a tablet that syncs at the same moment never sees it half written or gone.
- Everything goes through the reMarkable cloud with rmapi, an unofficial client: a change of that cloud can break it.
- A document is found by its name: two documents of the same name in the same folder cannot be told apart. The page waits,
  and `status` says to rename one.

    scripts/install.sh [--dry-run] [--no-service] [--link-dir DIR]
    scripts/check.sh [--install-only] [--link-dir DIR]
    zsh tests/selftest.sh
