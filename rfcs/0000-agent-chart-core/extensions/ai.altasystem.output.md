# `ai.altasystem.output`

A document the agent makes again and again (a brief, a report): the author says what it holds, the agent writes the
content, the host lays it out. The person changes the sections, the length and the tone by talking.

```json
"requires": ["ai.altasystem.output"],
"extensions": {
  "ai.altasystem.output": {
    "output": {
      "renderings": ["page"],
      "sections": {
        "agenda": { "type": "timeline", "title": "Agenda", "ask": "Today's events, each at its time." },
        "todo": { "type": "checklist", "title": "To do", "ask": "What is left to do, the most urgent first.", "max": 8 }
      }
    },
    "personalize": { "about": "personalize/about.md" }
  }
}
```

| Field | What it says | Reference |
|---|---|---|
| `output` | the renderings, the sections and what goes in each, the editions, what is cut first when it is too long | alta-chart §9b |
| `personalize` | the conversation after the install: `about`, a file that says what the chart does by default and what to learn from the person | alta-chart §9a |

The files are in the folder `ai.altasystem.output/`. The edition an automation makes is written in the engine's page:
`automations.<id>.edition`.

**Why it is not in the core.** A host that takes it has to carry a layout engine, and the conversation has only been run on
OpenClaw. An agent that writes a file in Markdown needs none of it.
