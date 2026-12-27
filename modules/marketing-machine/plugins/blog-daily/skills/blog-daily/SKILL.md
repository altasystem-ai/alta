---
name: blog-daily
description: The blog - the draft of each working day, the queue of subjects, the daily review of the drafts, an article the lead asks for.
---

# Blog articles: the daily draft and its review

- The flow `blog-daily` writes one draft each working day at 07:30 from the first subject of the queue, with one
  search it aims at, once per language the block `marketing-machine/site` names (`languages: en, fr`; the versions
  share one `translation` key). Each working day at 09:00 it gathers the drafts not yet reviewed, one item per
  article; the owner keeps some, and only those are
  written to the articles folder of the site's git folder, on a new branch. On a Lovable site, that branch is sent to
  the branch the project syncs with, and the flow `site-publish` asks the owner before the site online changes; the
  site must already show the articles of that folder (asked once of Lovable when the blog is set up). A draft is
  never published any other way.
- The queue is the `article` document titled "Subject queue": one line per subject, with the search it aims at and
  where the idea comes from (an audit, a question to the assistants, the owner, the lead). Add a subject the owner or
  the lead gives at the place they say; remove one already written.
- A subject wanted now: the owner can start the flow with the choice `subject`; the lead asks with the task
  `article`, answered with the draft as an `article` document and its text in the result folder. Say
  `article.drafted` with `file` after an article written outside the flow.
- Every draft follows `voice`, claims nothing `offer` does not support, names its photo from `material`, and cites
  the source of every figure.
