---
name: ai-visibility
description: Visibility of the brand in AI assistants' answers - the weekly check, its list of questions, the trend.
---

# Visibility in AI answers

- The flow `ai-visibility` runs on Wednesday at 08:00: it puts a fixed list of questions (20 at most) to ChatGPT,
  Claude and Perplexity through their APIs and counts the answers that cite the brand, against the weeks before. It
  writes a document of kind `ai-visibility`.
- Each assistant needs its own paid API key, kept with the flows' secrets (OPENAI_API_KEY, ANTHROPIC_API_KEY,
  PERPLEXITY_API_KEY). The run does not start while one is missing: say which. About 20 questions a week costs a few
  cents per assistant.
- The list stays the same from week to week so that weeks compare. Change it only when the owner or the lead asks,
  and say so in the next document.
- An answer obtained through an API is not always the one the assistant's app gives, and a change shows over weeks:
  say both whenever a figure is quoted.
- A question where a competitor is cited and the company is not is a subject for the blog queue.
