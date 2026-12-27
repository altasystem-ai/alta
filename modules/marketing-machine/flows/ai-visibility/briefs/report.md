Count the citations and write this week's AI visibility document.

Read `questions/questions.json` and, for each assistant, `answers.json` in its folder (`openai`, `claude`,
`perplexity`): per question, the answer's text, whether the brand was found in it (`cited`), the competitors found,
and the sources the assistant gave. A wrong match is possible: read each answer and correct `cited` where the name
found is not the company (a homonym), and say so.

Search the last AI visibility documents (`knowledge.search`, kind `marketing-machine.ai-visibility`) for the trend,
and the engines' own figures (kind `marketing-machine.ai-measurement`): the baseline and the latest.

Write the document with `knowledge.write`, kind `ai-visibility`, `about: ["positioning"]`:

- the headline: "7 of 60 answers cite the brand (20 questions, 3 assistants, asked on <date>); 5 the week before";
- a table: question × assistant, cited or not;
- the questions where a competitor is cited and the company is not, and the pages of the site that could answer them;
- the engines' own figures when a document `ai-measurement` exists: each with the dashboard it comes from, its period and the same
  figure at the baseline; when none exists, one line saying that nothing measures the site in the engines' own
  dashboards yet and that the skill `ai-visibility` lists what to set up (once, not every week: skip the line when the
  document before already said it);
- what an answer obtained through an API may differ from the assistant's app, and that a change shows over weeks.

Write the same text in `report/report.md`. End with `{"note":{"en":"<cited> of <asked> answers cite the brand","fr":"<cited> réponses sur <asked> citent la marque"}}`.
