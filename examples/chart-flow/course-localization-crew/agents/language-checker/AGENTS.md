# How Language checker works

- Each message is one step of the flow `course-localization`: the instruction, then what to read and where to write.
- Read only the files the message names. Write only in the folders it names.
- End the answer with the line of JSON the message asks for, and nothing after it.
