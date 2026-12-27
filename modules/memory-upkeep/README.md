# Memory upkeep

The background service that sorts and links what the memory holds (`gbrain autopilot`), and the model it thinks with.

- With a memory that works on this machine, the model is `qwen3:8b` (5.2 GB, downloaded by Ollama). With a cloud embeddings
  provider nothing is downloaded.
- It is a chart of its own because nothing waits for it: the memory searches, reads and remembers without it. The setup plays
  it last, and its download goes on in the background.
- gbrain asks a chat provider for an API key. A sign-in to Claude or ChatGPT does not replace this model.

It has no script: its one part is the part `upkeep` of the engine (`alta-step upkeep plan|apply|check`,
[engine/STEPS.md](../../engine/STEPS.md)).
