#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
export HOME="$TMP/home"
export EXTERNAL_DRIVE_VOLUMES="$TMP/volumes" ALTA_MEDIA_LIBRARY="$TMP/library"
mkdir -p "$EXTERNAL_DRIVE_VOLUMES/Card/DCIM" "$EXTERNAL_DRIVE_VOLUMES/USB"
printf photo > "$EXTERNAL_DRIVE_VOLUMES/Card/DCIM/photo.JPG"
printf video > "$EXTERNAL_DRIVE_VOLUMES/USB/movie.mp4"
printf audio > "$EXTERNAL_DRIVE_VOLUMES/USB/audio.wav"
touch -t 202107141200 "$EXTERNAL_DRIVE_VOLUMES/USB/movie.mp4"
printf ignore > "$EXTERNAL_DRIVE_VOLUMES/USB/note.txt"
ln -s "$EXTERNAL_DRIVE_VOLUMES/USB/movie.mp4" "$EXTERNAL_DRIVE_VOLUMES/USB/link.mp4"
# What was thrown away on the drive, and the twins macOS writes, are no media of the owner.
mkdir -p "$EXTERNAL_DRIVE_VOLUMES/Card/.Trashes/501"
printf thrown > "$EXTERNAL_DRIVE_VOLUMES/Card/.Trashes/501/deleted.jpg"
printf twin > "$EXTERNAL_DRIVE_VOLUMES/Card/DCIM/._photo.JPG"
"$ROOT/external-drive-ingest.sh"
test "$(find "$ALTA_MEDIA_LIBRARY" -type f | wc -l | tr -d ' ')" = 3
# An imported file keeps the date it has on the drive, not the day of the import.
test ! "$ALTA_MEDIA_LIBRARY"/*.mp4 -nt "$EXTERNAL_DRIVE_VOLUMES/USB/movie.mp4"
test ! "$ALTA_MEDIA_LIBRARY"/*.mp4 -ot "$EXTERNAL_DRIVE_VOLUMES/USB/movie.mp4"
"$ROOT/external-drive-ingest.sh"
test "$(find "$ALTA_MEDIA_LIBRARY" -type f | wc -l | tr -d ' ')" = 3
test -f "$EXTERNAL_DRIVE_VOLUMES/Card/DCIM/photo.JPG"
HOME="$TMP/home" "$ROOT/scripts/install.sh" --no-load
HOME="$TMP/home" "$ROOT/scripts/check.sh" --no-load
# The template parses as a plist everywhere (alta-bootstrap adds plutil -lint where macOS has it).
python3 -c 'import plistlib, sys; plistlib.load(open(sys.argv[1], "rb"))' "$ROOT/../../engine/launchagents/ai.altasystem.external-drive-ingest.plist"
python3 "$ROOT/tests/mount_event.py"
# Exercise normal installation through bootstrap, but with fake service managers only: launchctl (macOS), systemctl
# and loginctl (Linux, lib/alta_platform.py), so the host's own launchd or systemd is never touched.
cat > "$TMP/launchctl" <<'STUB'
#!/bin/sh
case "$1" in
  print) test -f "$HOME/loaded" ;;
  bootstrap) printf '%s\n' "$*" >> "$HOME/service-calls"; touch "$HOME/loaded" ;;
  *) exit 99 ;;
esac
STUB
cat > "$TMP/systemctl" <<'STUB'
#!/bin/sh
[ "$1" = --user ] || exit 99
case "$2" in
  is-active) test -f "$HOME/loaded" ;;
  daemon-reload) ;;
  enable) printf '%s\n' "$*" >> "$HOME/service-calls"; touch "$HOME/loaded" ;;
  *) exit 99 ;;
esac
STUB
printf '#!/bin/sh\necho Linger=yes\n' > "$TMP/loginctl"
chmod +x "$TMP/launchctl" "$TMP/systemctl" "$TMP/loginctl"
export ALTA_BOOTSTRAP_OPENCLAW="$TMP/no-openclaw" # never the real one of this machine
export ALTA_BOOTSTRAP_LAUNCHCTL="$TMP/launchctl" ALTA_PLATFORM_SYSTEMCTL="$TMP/systemctl" ALTA_PLATFORM_LOGINCTL="$TMP/loginctl"
# Where this platform keeps the rendered plist (~/Library/LaunchAgents on macOS, ~/.config/alta/launchagents on Linux).
PLIST="$(python3 -I -c 'import sys; sys.path.insert(0, sys.argv[1]); import alta_platform as P; print(P.user_services_dir())' \
  "$ROOT/../../engine/lib")/ai.altasystem.external-drive-ingest.plist"
"$ROOT/scripts/install.sh"
"$ROOT/scripts/install.sh"
"$ROOT/scripts/check.sh"
test "$(wc -l < "$HOME/service-calls" | tr -d ' ')" = 1
# An older plist fails the check and is replaced; the library the owner set in it is kept.
rm "$HOME/loaded"
python3 -I - "$PLIST" <<'PY'
import plistlib, sys
d = plistlib.load(open(sys.argv[1], "rb"))
d["Nice"] = 19
d.setdefault("EnvironmentVariables", {})["ALTA_MEDIA_LIBRARY"] = "/Volumes/Photos"
plistlib.dump(d, open(sys.argv[1], "wb"))
PY
if "$ROOT/scripts/check.sh" --no-load > "$TMP/drift-check.log" 2>&1; then exit 1; fi
"$ROOT/scripts/install.sh"
"$ROOT/scripts/check.sh"
python3 -I - "$PLIST" <<'PY'
import plistlib, sys
d = plistlib.load(open(sys.argv[1], "rb"))
assert d.get("Nice") != 19 and d["EnvironmentVariables"]["ALTA_MEDIA_LIBRARY"] == "/Volumes/Photos", d
PY
ls "$HOME"/.local/share/archive/*/services/ai.altasystem.external-drive-ingest.*.plist > /dev/null
echo 'PASS bootstrap installer: simulated load/check; idempotent registration; an older plist replaced, the owner library kept'
echo 'PASS external-drive-ingest: photo/video/audio, multiple volumes, idempotence, symlink exclusion, source preservation, install/check'
