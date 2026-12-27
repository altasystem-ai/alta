# Homebrew formula (HEAD only until the first public release). Use from a tap that carries this file:
#   brew install --HEAD remarkable
class Remarkable < Formula
  desc "reMarkable cloud toolkit: watcher, annotation pull, redraws, write queue, allowlisted sender"
  homepage "https://github.com/altasystem-ai/alta/tree/main/modules/remarkable-tools"
  head "https://github.com/altasystem-ai/alta.git", branch: "main"
  license "Apache-2.0"

  def install
    cmds = %w[rm-deliver rm-watch.py rm-pull-annotations.py rm-redraw.py rm-append-lines.py
              rm-write-queue.py rm-new-notebook.py rm-send.py]
    cd "modules/remarkable-tools" do
      libexec.install cmds, "hershey.json", "config", "scripts"
    end
    cmds.each { |c| bin.install_symlink libexec/c }
  end

  def caveats
    <<~EOS
      Needs rmapi installed and paired (https://github.com/ddvk/rmapi).
      Config: #{libexec}/config/config.json.example -> ~/.config/remarkable/config.json (chmod 600).
    EOS
  end

  test do
    assert_match "OK", shell_output("#{bin}/rm-send.py selftest")
  end
end
