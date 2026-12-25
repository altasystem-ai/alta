# social-media: the social media member of a space

An agent chart (`kind: "agent"`, installed once per space, `space.requires: ["lead"]`): one agent, `social`, named
Sacha, that works for the space's lead. It publishes the videos the owner keeps on TikTok, Instagram (and the linked
Facebook page, shared from Instagram in the same step), YouTube Shorts and LinkedIn (a profile or a page), each from
the Android phone that holds the account, reads their figures and their hooks, watches the niche each morning, and
asks the video editor of the space (the chart `video-editor`, Eden) for the ideas the owner keeps.

```sh
alta lint --strict modules/social-media
alta install modules/social-media --space <space>   # the plan first; --yes runs it, once the space has a lead
```

## What the chart ships

| | |
|---|---|
| `agents/social/` | Sacha (`SOUL.md`, `IDENTITY.md`, `AGENTS.md`): knowledge, thread, event and phone tools, files of its workspace; no web, no command, no `channel.send`, no runtime node tool (`devices.use` denied) |
| `plugins/social-publishing/` | per app (TikTok, Instagram, YouTube, LinkedIn): the screens from the home screen to the post, the settings (the AI-made label, the share to Facebook), and what stops the step |
| `plugins/social-figures/`, `plugins/niche-watch/` | values `performance` and `watch`: how the agent reads the figures and the hooks, and writes the watch |
| `flows/post/` | always: on `chart.video-editor.video.ready` (or started by the owner with a video), the captions and the hour prepared, the owner's decision, the cadence, then each account posted from its phone and its link found |
| `flows/performance/` | value `performance` (on): each day at 06:30, the figures of the videos of the last 30 days and their hooks |
| `flows/watch/` | value `watch` (on): each day at 07:00, the niche's public sources, a watch with references, hook ideas and subjects, the owner's pick, the requests to the video editor |
| `flows/social-week/` | always: on `chart.team-lead.report.requested`, the part of the week for the lead's report |

## Blocks

Scope `chart`, proposed by the agent, confirmed by the owner:

- `social-media/accounts`: each account, its network (`tiktok`, `instagram`, `youtube`, `linkedin-profile`,
  `linkedin-page`), its handle, the phone that holds it (its name in System › Phones), the Android package of its app,
  the Facebook page an Instagram account shares to, and the ids of the Instagram professional accounts and Facebook
  pages whose figures are read. `post` waits for it **confirmed**.
- `social-media/niche`: themes, keywords, hashtags, business accounts to follow, language, country.
- `social-media/cadence`: posts a day per account (two at most) and the best hours.

It reads the lead's blocks `offer`, `audience`, `positioning`, `goals`, `voice`, `material`, and writes the documents
`social-media.week`, `.post`, `.performance`, `.watch`. Events: `chart.social-media.report.ready` (facts `week`,
`file`), `post.published` (facts `network`, `account`), `performance.ready`, `watch.ready`.

## Publishing: every guard is held outside the agent's words

The flow `post`:

1. `prepare` (agent): per account, the caption and hashtags, one hour; from the blocks, the last figures and watches,
   and the thread that asked for the video (the event's `brief`).
2. `propose` (script): one item per account, its title written by the script ("TikTok · @account · phone-01 ·
   18:00"), its caption as a file, and `covers.json`, the only texts a phone step may type.
3. `decide` (the owner, `ask: "pick"`): the publish decision, the video, the accounts, the captions, the hour. Keeping
   none with a comment sends the captions back.
4. `schedule` (script): the **cadence** (at most two posts a day per account, the input `per-day` lowers it; counted
   from the runs of this flow on the machine, published, going, planned or failed, one run at a time, never from an agent's word), then the wait
   for the hour (24 hours at most). It writes one list per network, each item on its phone.
5. `publish-<network>` (agent, once per account): the step's `phone` lends the item's phone (`node: { item: "phone" }`)
   with only the network's app and Android's photo picker, 40 acts, the captions the owner kept (`covers`) and the
   video (`files`): the engine puts the video in the phone's gallery through adb before the agent is asked. Any other
   app stops the step; the agent stops itself on a screen its skill does not describe.
6. `link-<network>` (agent): the post found on the profile and its link written, with no text to type; says
   `post.published`.
7. `record` (agent): the document `post`.

What the agent never does is said in its files and its skills: create an account, sign in, type a password or a code,
like, follow, comment, send a message, buy. The engine refuses any text not kept by the owner and any act outside the
step's apps.

**What the machine needs** (System › Phones): each phone paired to the runtime (OpenClaw's Android app, its
Accessibility Control on), adb installed (`android-platform-tools`), the phone paired with adb (USB, or wireless
debugging), and linked by the owner with the executor `phone.link` on a server started with `--allow-phone-files`.

## Figures and the watch

- Instagram and Facebook: Meta's Graph API (insights), token `INSTAGRAM_TOKEN`. YouTube: YouTube Analytics, token
  `YOUTUBE_TOKEN`. TikTok and a LinkedIn page: the statistics screens of their app, by a step with `phone` and no
  `covers` (nothing can be typed), 30 acts. Read only, everywhere.
- Hooks: the first 3 seconds of each own video cut by `ffmpeg` and transcribed by `whisper-cli` with the model of the
  module `local-transcription`, on this machine; when one is missing, the report says so and goes on.
- The watch: YouTube Data API search (`YOUTUBE_API_KEY`), Instagram business discovery and hashtag search (through
  the company's own account, `INSTAGRAM_TOKEN`), TikTok Creative Center's public pages (no account). The ideas kept
  are written as requests by a script and sent by the agent to `video-editor/editor` with the task `video` (from the
  rushes) or `motion` (motion design): the hook, the subject, the length, the networks.

## The contract with the video editor

- Ask: a thread to `video-editor/editor`, task `video` or `motion`; the text gives the hook, the subject, the length
  in seconds and the networks.
- Result: `chart.video-editor.video.ready`, only for a video the owner kept, with `file` (an mp4, 1080×1920),
  `duration`, `brief` (the thread or the run), `aiMade`, `captions`, `thread`, `document`, `run`. The flow `post`
  starts on it, with `file`, `brief` and `aiMade`.

## Limits of this version

- The screens of the apps change: each skill describes them as known today; a real phone is needed to check them, and
  a screen that changed stops the step (nothing posted), it never guesses.
- The hour is waited for inside the step `schedule` (24 hours at most), not by the engine.
- The cadence's ceiling (two) is in the flow's script; a chart value does not reach a flow's script in this version,
  so the block `cadence` and the input `per-day` can only lower it.
- `performance` needs both `INSTAGRAM_TOKEN` and `YOUTUBE_TOKEN` to start, and `watch` both `INSTAGRAM_TOKEN` and
  `YOUTUBE_API_KEY` (a flow's run waits for all its secrets). A YouTube OAuth token expires: the owner pastes a fresh
  one until a sign-in for it exists.
- TikTok Creative Center's pages are read as a browser reads them; when TikTok changes them, the step says it could
  not read them.
- Sacha takes no thread from another agent (an agent that may act on a phone answers no other chart's words).
- The agent drives one phone at a time: a step whose agent or phone is busy is tried again a few minutes later.

## Tests

`tests/social-media.test.ts`: lint with no warning, the install plan, the contract with the lead and with the video
editor, the cadence, the flow `post` end to end on the fake phone with the fake adb, a run stopped by an unexpected
screen, the performance and watch scripts against a fake network, the requests to the video editor.
