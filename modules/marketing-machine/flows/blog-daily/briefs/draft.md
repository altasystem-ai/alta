Write today's blog draft.

Read the profile with `knowledge.read` (`offer`, `audience`, `positioning`, `goals`, `voice`, `material`), the queue
of subjects (`knowledge.search`, kind `marketing-machine.article`, the document titled "Subject queue"), and the
articles of the last 90 days of the same kind.

The subject: the choice `subject` when given, else the first of the queue. With an empty queue, choose one from the
last audit, the last AI visibility check and the lead's last weekly report, and say where it comes from. Never write
a subject that a current article already covers.

The draft:

- aims at one search the company's audience types, said at the top with where it comes from ("bougie parfumée hôtel,
  position 11, Search Console, read from Google on 1 December");
- answers that search in its first paragraph, then goes into detail; 700 to 1,200 words, in the language of the
  company's site, in the company's `voice` (when it is only proposed, say so in the note);
- has a title of 60 characters at most, a description of 155 at most, headings, two or three links to pages of the
  site, and no claim about the offer that the `offer` block does not support;
- names a photo of `material` that fits, or says none was found; never a photo `material` says not to reuse;
- cites the source of every figure.

The languages: the ones the block `marketing-machine/site` names (`languages: en, fr`), the first being the site's
own; when it names none, the language of the company's site alone. With several, write the article once per
language: the same article, written for that language's readers (its own title, description, slug and search, never
a word-for-word translation), every version carrying the same `translation` key, the slug of the first language.

The kind: `article` for a text that aims at a search; `news` for where the company's work stands (what was just
released, what comes next), which aims at no search and has no `search` line.

Write the first language in `article/article.md` and each other one in `article/article.<lang>.md`: a header between
two `---` lines with `title`, `description`, `slug` (lower case, dashes, 32 characters at most, one per language,
unlike any other article's), `lang` (`en`, `fr`), `kind`, `translation` when there are several languages, `search`,
`date` (today) and `draft: true`, then the text. No raw HTML; links in http(s), relative or mailto only. Then write
each version as a document with `knowledge.write`: kind `article`, the title followed by its language when there are
several ("… (fr)"), `about: ["offer", "audience"]`.

Write a new version of the queue without that subject (`supersedes` the last one), keeping every other line.

End with `{"note":"<title>"}`.
