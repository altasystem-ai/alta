Write today's blog draft.

Read the profile with `knowledge.read` (`offer`, `audience`, `positioning`, `goals`, `voice`, `material`), the queue
of subjects (`knowledge.search`, kind `marketing-machine.article`, the document titled "Subject queue"), and the
articles of the last 90 days of the same kind.

The subject: the choice `subject` when given, else the first of the queue. With an empty queue, choose one from the
last audit, the last AI visibility check and the lead's last weekly report, and say where it comes from. Never write
a subject that a current article already covers.

The draft:

- aims at one search the company's audience types, said at the top with where it comes from ("bougie parfumée hôtel,
  position 11, Search Console export of 1 December");
- answers that search in its first paragraph, then goes into detail; 700 to 1,200 words, in the language of the
  company's site, in the company's `voice` (when it is only proposed, say so in the note);
- has a title of 60 characters at most, a description of 155 at most, headings, two or three links to pages of the
  site, and no claim about the offer that the `offer` block does not support;
- names a photo of `material` that fits, or says none was found; never a photo `material` says not to reuse;
- cites the source of every figure.

Write it in `article/article.md`: a header between two `---` lines with `title`, `description`, `slug` (lower case,
dashes), `search`, `date` (today) and `draft: true`, then the text. Then write it as a document with
`knowledge.write`: kind `article`, the title, `about: ["offer", "audience"]`.

Write a new version of the queue without that subject (`supersedes` the last one), keeping every other line.

End with `{"note":"<title>"}`.
