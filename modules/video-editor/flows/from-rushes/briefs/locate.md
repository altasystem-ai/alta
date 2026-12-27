Read where the rushes are and how the videos look.

Read the blocks `video-editor/rushes` and `video-editor/brand` with `knowledge.read` (the confirmed text first, else
the proposal). Write one file, `settings.json`, in the folder `settings`:

```json
{ "rushes": "/Users/name/Movies/Rushes", "music": "/Users/name/Music/Videos",
  "colors": { "primary": "#1B2A41", "secondary": "#F2C14E", "text": "#FFFFFF" },
  "fontName": "Inter", "font": "/Users/name/Library/Fonts/Inter-Bold.ttf", "duration": 30 }
```

- `rushes`, `music`: the absolute paths the block `rushes` gives; `music` only when it names one.
- `colors`: the three colours of the block `brand` as `#RRGGBB` (main, second, text); leave out a colour it does not give.
- `fontName`: the name of the font; `font`: the absolute path of its file, only when the block gives one.
- `duration`: the usual duration of a video in seconds, when the block says it (3 to 180).

Copy only what the blocks say; never guess a path or a colour. When the block `rushes` names no rushes folder, write
nothing and end with `{"refused":{"en":"The block rushes names no rushes folder.","fr":"Le bloc rushes ne nomme aucun dossier de rushes."}}`. Otherwise end with
`{"note":"<the rushes folder>"}`.
