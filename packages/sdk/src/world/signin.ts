// Ready-made sign-in steps: one template per flow of the standard (core/runs/signin.ts), each a plain declaration of
// the `signin.cli` executor and its `signin` proof. `alta world new signin <dir> --template <flow> [--tool <id>]` writes a
// quest pack with one of them; the docs show the same declarations (guides/quests/sign-in-step). A template only
// declares data: the programs a pack may run, their arguments and the widest list of hosts stay in the game's code.

import { SIGNIN_FLOWS, SIGNIN_TOOLS, signinTool, type SigninFlow } from "../../../../core/runs/signin";

type T2 = { en: string; fr: string };
const L = (en: string, fr: string): T2 => ({ en, fr });

export interface SigninTemplate {
  flow: SigninFlow;
  /** The tool the template uses when none is given. */
  tool: string;
  /** What the template is for, in one line (the CLI's help and the docs). */
  summary: string;
  /** What the player sees, in one line. */
  player: string;
}

export const SIGNIN_TEMPLATES: Readonly<Record<SigninFlow, SigninTemplate>> = {
  "link-code": { flow: "link-code", tool: "claude", summary: "Browser link + pasted code (Claude Code style).", player: "A button opens the sign-in page in their own browser; they paste the code it shows in the page." },
  "page-code": { flow: "page-code", tool: "rmapi", summary: "The provider's page gives a one-time code (reMarkable style): the page is known before the run.", player: "A button opens the provider's page in their own browser; they paste the code it shows in the page." },
  "device-code": { flow: "device-code", tool: "gh", summary: "Device code shown to the player (GitHub CLI, Codex): link + short code, nothing to paste.", player: "A button opens the provider's page and a short code to type there; the step ticks by itself." },
  "email-link": { flow: "email-link", tool: "practice", summary: "Magic link: the tool sends an e-mail and waits; the player confirms in their own browser.", player: "A line says to open the e-mail (and the page, when the tool gives one); the step ticks by itself." },
  secret: { flow: "secret", tool: "gh", summary: "A password or token typed in the page, straight to the program's standard input.", player: "A password field in the card; the value goes to their own server, then to the program, and is erased." },
  "tool-browser": { flow: "tool-browser", tool: "claude", summary: "The tool's own browser flow, in a Terminal window on the player's Mac (local, with a screen).", player: "A Terminal window opens on their Mac and the tool opens its browser there." },
};

/** The tools that offer a flow (for help texts and problems). */
export const toolsFor = (flow: SigninFlow) => SIGNIN_TOOLS.filter(t => t.ways[flow]).map(t => t.id);

/** One `signin.cli` step of a template, valid as written (tested with `alta lint`). */
export function signinStep(flow: SigninFlow, toolId?: string, id = "sign-in") {
  const tpl = SIGNIN_TEMPLATES[flow];
  if (!tpl) throw new Error(`unknown template ${String(flow)}: ${SIGNIN_FLOWS.join(", ")}`);
  const t = signinTool(toolId ?? tpl.tool);
  if (!t) throw new Error(`unknown tool ${String(toolId)}: ${SIGNIN_TOOLS.map(x => x.id).join(", ")}`);
  const way = t.ways[flow];
  if (!way) throw new Error(`${t.id} does not offer the ${flow} flow; tools that do: ${toolsFor(flow).join(", ")}`);
  const args: Record<string, unknown> = { tool: t.id, flow };
  if (way.hosts?.length) args.hosts = way.hosts.join(",");
  const step: Record<string, unknown> = {
    id, kind: "action",
    title: L(`Sign in to ${t.label.en}`, `Connecte-toi à ${t.label.fr}`),
    hint: {
      "link-code": L("In your own browser: paste here the code the page gives you", "Dans ton propre navigateur : colle ici le code que la page te donne"),
      "page-code": L("In your own browser: paste here the code the page gives you", "Dans ton propre navigateur : colle ici le code que la page te donne"),
      "device-code": L("In your own browser: type there the code shown here", "Dans ton propre navigateur : tape là-bas le code affiché ici"),
      "email-link": L("Confirm the e-mail in your own browser", "Confirme l'e-mail dans ton propre navigateur"),
      secret: L("Your token goes only to your own server, then to the program", "Ton jeton va seulement à ton propre serveur, puis au programme"),
      "tool-browser": L("In a Terminal window and the browser of this Mac", "Dans une fenêtre Terminal et le navigateur de ce Mac"),
    }[flow],
  };
  // The tool's own browser flow needs a Terminal window and a screen: only on the player's own machine.
  if (flow === "tool-browser") step.host = "local";
  if (flow === "secret") {
    step.inputs = [{ id: "token", kind: "secret", label: L(`Your ${t.label.en} token`, `Ton jeton ${t.label.fr}`) }];
    args.token = { input: "token" };
  }
  step.run = { do: "signin.cli", args };
  step.check = { type: "signin", tool: t.id };
  return step;
}

/** A quest pack with one quest whose only step is the template's sign-in (`alta world new signin`). */
export function signinPack(id: string, branch: string, flow: SigninFlow, toolId?: string) {
  const step = signinStep(flow, toolId);
  const t = signinTool((step.check as { tool: string }).tool)!;
  return {
    schema: "alta.quests/0.3", branch,
    quests: [{
      id: `${id}-signin`, uid: `${branch}.${id}.signin`, act: 1, giver: "daemon",
      title: step.title,
      summary: L(`Sign in to ${t.label.en} from your own browser. Replace this text: why the player needs it.`, `Connecte-toi à ${t.label.fr} depuis ton propre navigateur. Remplace ce texte : pourquoi le joueur en a besoin.`),
      reward: { xp: 30 },
      steps: [step],
    }],
  };
}
