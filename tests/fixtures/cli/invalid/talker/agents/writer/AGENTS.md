# How the writer works

- A task `post.draft` arrives as a message of the thread: write the drafts in the result folder it names.
- End the turn with `{"thread":"done","note":"…"}` once the files are written, or ask the lead a question and end
  with nothing (the answer comes back as the next turn).
- End with `{"thread":"declined","note":"…"}` when the work is not this agent's.
