"""alta-library listen, offline: fake yt-dlp, whisper-cli and ffmpeg. The sound is taken with no account, transcribed,
then deleted; the text is split by ten minutes; what cannot be read says why and leaves nothing."""
import json, os, stat, sys, tempfile, unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from test_library import run  # noqa: E402

YTDLP = """#!/bin/sh
echo "$@" > "$HOME/ytdlp-args"
pwd > "$HOME/ytdlp-dir"
case "$*" in
  *private*) echo "ERROR: [youtube] x: Private video. Sign in if you've been granted access" >&2; exit 1 ;;
  *broken*) echo "ERROR: [generic] Unable to download webpage: HTTP Error 404" >&2; exit 1 ;;
  *mute*) echo "ERROR:" >&2; exit 1 ;;
  *org/live*) echo "[download] talk does not pass filter (!is_live), skipping .." ; exit 0 ;;
esac
echo sound > sound.m4a
echo '{"title":"The | talk","uploader":"A Channel","upload_date":"20240131","duration":1260}' > sound.info.json
"""
WHISPER = """#!/bin/sh
echo "[00:00:00.000 --> 00:00:04.000]   Sit upright and close the eyes."
echo "[00:09:58.000 --> 00:10:02.000]   Breathe slowly."
echo "[00:20:01.500 --> 00:20:03.000]   Open the eyes."
"""
FFMPEG = "#!/bin/sh\nfor last; do :; done\necho wav > \"$last\"\n"


class Listen(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory()
        self.addCleanup(self.t.cleanup)
        self.home = self.t.name
        self.tmp = os.path.join(self.home, "tmp")
        os.makedirs(self.tmp)
        self.lib = os.path.join(self.home, "library")
        self.env = {"HOME": self.home, "ALTA_LIBRARY_ROOT": self.lib, "TMPDIR": self.tmp, "PATH": "/usr/bin:/bin"}
        tempfile.tempdir = None
        self.addCleanup(setattr, tempfile, "tempdir", None)
        self.put(".local/share/alta-library/yt-dlp/bin/yt-dlp", YTDLP)
        self.put(".local/share/alta-library/yt-dlp/updated", "")
        self.put(".local/bin/ffmpeg", FFMPEG)

    def put(self, rel, text):
        p = os.path.join(self.home, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            f.write(text)
        os.chmod(p, stat.S_IRWXU)

    def hears(self):
        self.put(".local/bin/whisper-cli", WHISPER)
        self.put(".local/share/alta/models/whisper/ggml-test.bin", "model")

    def listen(self, url="https://www.youtube.com/watch?v=abc", *more, cut=False):
        with mock.patch.dict(os.environ, {"https_proxy": "", "HTTPS_PROXY": ""}), \
                mock.patch("socket.create_connection", side_effect=OSError("unreachable") if cut else None):
            return run(self.env, "listen", url, "--slug", "a-talk", *more)

    def test_transcript(self):
        self.hears()
        code, out = self.listen("https://www.youtube.com/watch?v=abc", "--author", "A. Speaker")
        self.assertEqual(code, 0, out)
        self.assertIn("OK a-talk | 2 parts", out)
        ch = os.path.join(self.lib, "books/a-talk/chapters")
        self.assertEqual(sorted(os.listdir(ch)), ["01.txt", "02.txt", "INDEX.md"])
        with open(os.path.join(ch, "01.txt"), encoding="utf-8") as f:
            self.assertEqual(f.read(), "[0:00:00] Sit upright and close the eyes.\n[0:09:58] Breathe slowly.\n")
        with open(os.path.join(ch, "INDEX.md"), encoding="utf-8") as f:
            self.assertIn("| 0:20:01 | 02.txt |", f.read())
        with open(os.path.join(self.lib, "_sources/a-talk/source.json"), encoding="utf-8") as f:
            src = json.load(f)
        self.assertEqual((src["origin"], src["published"], src["published_by"], src["minutes"]), ("https://www.youtube.com/watch?v=abc", "2024-01-31", "A Channel", 21))
        with open(os.path.join(self.home, "ytdlp-args"), encoding="utf-8") as f:
            args = f.read()
        for a in ("--no-cookies", "--no-cookies-from-browser", "--ignore-config", "--no-playlist", "-- https://www.youtube.com/watch?v=abc"):
            self.assertIn(a, args)
        # the sound is gone, with the folder it was in
        with open(os.path.join(self.home, "ytdlp-dir"), encoding="utf-8") as f:
            self.assertFalse(os.path.exists(f.read().strip()))
        self.assertEqual(os.listdir(self.tmp), [])
        self.assertIn("already transcribed", self.listen()[1])

    def test_refusals(self):
        self.hears()
        for url, why in (("https://example.org/private", "asks for an account"), ("https://example.org/live", "a live, or longer"),
                         ("https://example.org/broken", "HTTP Error 404"), ("https://example.org/mute", "(no sound on the page)")):
            code, out = self.listen(url)
            self.assertEqual(code, 2, out)
            self.assertIn("REASON ", out)
            self.assertIn(why, out)
        self.assertFalse(os.path.exists(os.path.join(self.lib, "books/a-talk")))
        self.assertEqual(os.listdir(self.tmp), [])

    def test_with_no_network_nothing_is_said_of_the_recording(self):
        self.hears()
        code, out = self.listen("https://example.org/broken", cut=True)
        self.assertEqual((code, "REASON" in out), (3, False), out)
        self.assertIn("OFFLINE ", out)

    def test_no_transcription_no_download(self):
        code, out = self.listen()
        self.assertEqual(code, 2)
        self.assertIn("local-transcription", out)
        self.assertFalse(os.path.exists(os.path.join(self.home, "ytdlp-args")))

    def test_public_addresses_only(self):
        for url in ("http://example.org/a", "https://127.0.0.1/a", "https://[::1]/a", "https://localhost/a", "https://nas.local/a",
                    "https://me:pw@example.org/a", "https://example.org:8443/a", "file:///etc/passwd", "--exec=x"):
            self.assertEqual(self.listen(url)[0], 1, url)


if __name__ == "__main__":
    unittest.main()
