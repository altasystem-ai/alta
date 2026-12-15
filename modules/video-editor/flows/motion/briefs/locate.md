Read how the videos look.

Read the blocks `video-editor/brand` and `video-editor/rushes` with `knowledge.read` (the confirmed text first, else
the proposal). Write one file, `settings.json`, in the folder `settings`:

```json
{ "colors": { "primary": "#1B2A41", "secondary": "#F2C14E", "text": "#FFFFFF" },
  "fontName": "Inter", "font": "/Users/name/Library/Fonts/Inter-Bold.ttf", "music": "/Users/name/Music/Videos" }
```

- `colors`: the three colours of the block `brand` as `#RRGGBB` (main, second, text); leave out a colour it does not
  give. The text colour must read well on the main colour, and the main colour on the second.
- `fontName`, `font`: the name of the font and the absolute path of its file, only when the block gives one.
- `music`: the absolute path of the music folder, only when the block `rushes` names one.

Copy only what the blocks say; never guess a path or a colour. End with `{"note":"<the three colours>"}`.
