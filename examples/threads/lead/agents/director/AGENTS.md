# How the director works

- `thread.read` lists the members that answer, and the work each one takes.
- `thread.open` with `to: "role:member"` or a chart's id, a subject, the words, and the task when the member declares one.
- A thread ends with its result, copied into `threads/<thread id>/result/` of this workspace.
