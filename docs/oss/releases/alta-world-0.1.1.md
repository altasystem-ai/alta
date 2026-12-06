# Alta World 0.1.1 (alpha)

Release notes, to paste into the GitHub Release when the owner publishes it.

---

Second alpha of Alta World, the game that sets up Alta OS on your Mac.

- **The charts catalogue is at https://registry.altasystem.ai**, and its index is signed with Alta's key: the
  repository the app ships as the default (`alta`) names that address and that key. The game reads only the
  catalogues the `alta` command fetched (`alta repo update`): it never downloads one itself.
- **Alta OS, carried for a blank Mac, comes from the public repository** altasystem-ai/alta, and its scripts also run
  on Linux (Python found wherever it is installed, GNU and BSD tools both).
- Security updates of dependencies (Dependabot alerts).

macOS on Apple silicon (arm64). Signed with a Developer ID and notarized by Apple.
Alpha: expect rough edges. Report bugs in the issues; report security problems privately (see SECURITY.md).
Docs: https://docs.altasystem.ai · Charts: https://registry.altasystem.ai

The SHA-256 of the DMG is in the attached `.sha256` file.
