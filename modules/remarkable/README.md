# remarkable (module remarkable)

The Alta side of the reMarkable. The device pipe (`rm-watch.py`, `rm-pull-annotations.py`, `rm-redraw.py`,
`rm-append-lines.py`, `rm-write-queue.py`, `rm-new-notebook.py`, `rm-send.py`, `rm-deliver`) is the standalone package
in the module `remarkable-tools` (`~/alta_system/alta-os/modules/remarkable-tools`; R-058: no OpenClaw, no Alta paths). This
module adds:

- skills `remarkable` (send, pull, create) and `remarkable-redraw` (tagged sketch to clean diagram);
- `remarkable-night-writes.sh`: `rm-write-queue.py apply --report-dir <OpenClaw workspace>/memory`, run by the
  automation "reMarkable night writes" (03:00);
- the watcher automation contract: `rm-watch.py` every 2 min, one agent turn per change, rules from the owner's
  `overlays/remarkable/remarkable-rules.md` (core repo).

`scripts/install.sh` also moves a package 0.1 config (`~/.config/alta/remarkable.json`) to the package 0.2 path
`~/.config/remarkable/config.json` (adds `data_dir` = `$ALTA_DATA_COLLECTION/remarkable`, default
`~/alta_system/data_collection/remarkable`, so backups and redraws stay where they were). The old file is left in place.
With no config at all (a new Mac), it writes a first one: the folder `home` is the tablet's top folder, with
rmapi's path when found, mode 600. The install quest pairs the tablet first (`tablet.pair`), so a new owner writes no file.

    scripts/install.sh [--dry-run] [--link-dir DIR] [--no-skills] [--skills-dir DIR]
    scripts/check.sh [--link-dir DIR]
    zsh tests/selftest.sh
