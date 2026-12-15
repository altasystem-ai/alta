Count the citations and write this week's AI visibility document.

Read `questions/questions.json` and, for each assistant, `answers.json` in its folder (`openai`, `claude`,
`perplexity`): per question, the answer's text, whether the brand was found in it (`cited`), the competitors found,
and the sources the assistant gave. A wrong match is possible: read each answer and correct `cited` where the name
found is not the company (a homonym), and say so.

Search the last AI visibility documents (`knowledge.search`, kind `marketing-machine.ai-visibility`) for the trend.

Write the document with `knowledge.write`, kind `ai-visibility`, `about: ["positioning"]`:

- the headline: "7 of 60 answers cite the brand (20 questions, 3 assistants, asked on <date>); 5 the week before";
- a table: question × assistant, cited or not;
- the questions where a competitor is cited and the company is not, and the pages of the site that could answer them;
- what an answer obtained through an API may differ from the assistant's app, and that a change shows over weeks.

Write the same text in `report/report.md`. End with `{"note":"<cited> of <asked> answers cite the brand"}`.
