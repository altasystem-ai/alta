Find the rushes folder.

Read the block `video-editor/rushes` with `knowledge.read` (its confirmed text first, else its proposal). Write one
file, `settings.json`, in the folder `settings`:

```json
{ "rushes": "/Users/name/Movies/Rushes", "music": "/Users/name/Music/Videos", "state": "confirmed" }
```

- `rushes`: the absolute path of the rushes folder, exactly as the block says it (an external drive is under
  `/Volumes/<drive name>/`).
- `music`: the absolute path of the music folder, only when the block names one.
- `state`: `confirmed` or `proposed`, the state of the text you read.

Copy only what the block says; never guess a path. When the block names no rushes folder, write nothing and end with
`{"refused":{"en":"The block rushes names no rushes folder.","fr":"Le bloc rushes ne nomme aucun dossier de rushes."}}`. Otherwise end with `{"note":"<the rushes folder>"}`.
