// Whether a folder can be opened. macOS holds the first program that opens Documents, Desktop, Downloads or a drive
// until the owner answers its window, and refuses it when they said no: the import would wait with no word, or find
// nothing. So another program opens the folder first, for a time.
import { spawn } from "node:child_process";

const WHY = {
  en: { wait: "macOS asks for access to this folder and got no answer.", no: "macOS does not give access to this folder.", how: "Allow Alta OS in System Settings, Privacy & Security, Files and Folders, then start the import again." },
  fr: { wait: "macOS demande l'accès à ce dossier et n'a pas eu de réponse.", no: "macOS ne donne pas accès à ce dossier.", how: "Autoriser Alta OS dans Réglages Système, Confidentialité et sécurité, Fichiers et dossiers, puis relancer l'import." },
};

/** Undefined once the folder opens, else why it does not, in the two languages. `wait`: how long, in ms. */
export function closedFolder(path, { wait = 60_000, bin = "/bin/ls" } = {}) {
  const why = what => ({ en: `${WHY.en[what]} ${WHY.en.how}`, fr: `${WHY.fr[what]} ${WHY.fr.how}` });
  return new Promise(ok => {
    const p = spawn(bin, [path], { stdio: "ignore" });
    // A program held by macOS may not end when it is told to: it is not waited for.
    const tm = setTimeout(() => { p.kill("SIGKILL"); p.unref(); ok(why("wait")); }, wait);
    p.on("error", () => { clearTimeout(tm); ok(undefined); });
    p.on("exit", code => { clearTimeout(tm); ok(code ? why("no") : undefined); });
  });
}
