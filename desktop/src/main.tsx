// Alta OS's page. Served by Alta OS's own server at `/` (started by the Mac app), or by Vite in demo.
import "@fontsource/hanken-grotesk/300.css";
import "@fontsource/hanken-grotesk/400.css";
import "@fontsource/hanken-grotesk/500.css";
import "@fontsource/hanken-grotesk/600.css";
import "@fontsource/newsreader/400.css";
import "@altasystem/ui/styles.css";
import "@altasystem/ui/themes/alta.css";
import "./styles.css";
import "@altasystem/ui/register";
import { createRoot } from "react-dom/client";
import { configure } from "@altasystem/ui";
import { configureStrings } from "@altasystem/ui-core";
import { App, startLang } from "./App";
import { openSession } from "./journey/session";

openSession().then(session => {
  // Every element of the library reads its client and language from here (before any of them is drawn).
  configureStrings({ style: { register: "impersonal", words: "neutral" } });
  configure({ client: session.client, lang: startLang() });
  document.documentElement.lang = startLang();
  createRoot(document.getElementById("root")!).render(<App session={session} />);
});
