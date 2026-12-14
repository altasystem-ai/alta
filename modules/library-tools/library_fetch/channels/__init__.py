"""Pluggable book channels (connectors) for library-fetch, one module per channel, class `Channel`.
Private channels (never in this repo): $ALTA_LIBRARY_CHANNELS_DIR/<name>.py
(default ~/.config/alta/library-channels.d/), same interface. Guide: docs/CONNECTORS.md."""
ALL = ["inbox", "kindle", "gutenberg", "wikisource", "internet_archive", "google_books", "open_access"]
