// The sessions without a server (the static demo, the tests): the example space's sessions with three of its agents,
// kept in memory. One waits with an ask, one works in a project's folder on a branch and waits too, one runs. A text
// sent gets an answer played as the live stream plays it (the owner's item, a step, the agent's words piece by
// piece, the end of the turn); a text sent while a turn runs is queued, as the server queues it. Nothing talks to a
// server, nothing is run anywhere.
import { AltaError } from "../client";
import {
  SESSION_TEXT_MAX, agentKey,
  type SessionAgent, type SessionAsk, type SessionEvent, type SessionItem, type SessionModes, type SessionStreamHandlers,
  type SessionView, type SessionsSource,
} from "../flows/sessions";

export interface SessionsDemoOptions {
  /** The language of the example's words (a runtime's words are in one language). */
  lang?: () => "en" | "fr";
  /** The time between two pieces of a played answer, in ms (default 45; 0 in a test). */
  tick?: number;
  now?: () => number;
}

const SPACE = "bakery";
const ADA: SessionAgent = { chart: "team-lead", agent: "director", title: { en: "Ada", fr: "Ada" } };
const IRIS: SessionAgent = { chart: "marketing-machine", agent: "marketer", title: { en: "Iris", fr: "Iris" } };
const ARCHITECT: SessionAgent = { chart: "alta-architecture", agent: "architect", title: { en: "Architect", fr: "Architecte" } };
const SITE = { id: "site", title: "Site" }, APP = { id: "app", title: "App" };

type L = { en: string; fr: string };
const l = (en: string, fr: string): L => ({ en, fr });
type DemoItem =
  /** `min`: minutes before the session's last activity. */
  | { kind: "owner" | "agent"; text: L; min: number }
  | { kind: "step"; title: L; min: number; status?: "pending" | "running" | "done" | "failed"; tool?: "read" | "edit" | "execute" | "search" | "fetch" | "think" | "other"; paths?: string[] };
interface DemoSession {
  id: string; agent: SessionAgent; title: L;
  /** Minutes since its last activity (never before the start of the owner's day), or, with `days`, the time of day (in minutes) that many days before. */
  ago: number; days?: number;
  project?: { id: string; title: string }; state?: "running" | "waiting"; git?: { branch: string; added: number; removed: number };
  items: DemoItem[]; plan?: { title: L; status: "pending" | "running" | "done" }[];
  ask?: { title: L; step?: number; options: { id: string; label: L; kind: SessionAsk["options"][number]["kind"] }[] };
  modes?: boolean;
  /** What its folder changed, when it is a git repository: each file, its counts and its patch. */
  changes?: { path: string; added: number; removed: number; patch: string }[];
}

/** One file changed: its patch as `git diff` writes it, and the counts of that patch. */
const change = (path: string, body: string) => {
  const lines = body.split("\n");
  return {
    path, added: lines.filter(x => x.startsWith("+")).length, removed: lines.filter(x => x.startsWith("-")).length,
    patch: `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n${body}`,
  };
};
const CART_CHANGES = [
  change("src/cart/tax.ts", `@@ -1,5 +1,6 @@
 import type { Cart, Item } from "./cart";
-import { VAT } from "../catalog/rates";
+import type { Category } from "../catalog/rates";
+import { round2 } from "../money";
 import { sum } from "../money";
 
 /** The VAT of one item of the cart. */
@@ -7,9 +8,36 @@ import { sum } from "../money";
 export function taxFor(item: Item) {
-  return item.price * VAT;
+  const rate = RATES[item.category] ?? 0.2;
+  return round2(item.price * rate);
 }
 
+/** The rate of each category. */
+const RATES: Record<Category, number> = {
+  bread: 0.055,
+  pastry: 0.1,
+  drink: 0.2,
+};
+
 /** The VAT of the whole cart. */
-export function totalTax(cart: Cart) {
-  return cart.items.reduce((n, item) => n + taxFor(item), 0);
-}
+export function totalTax(cart: Cart) {
+  return round2(sum(cart.items.map(taxFor)));
+}
+
+/** The VAT of the cart by rate, as the receipt prints it. */
+export function taxByRate(cart: Cart): Map<number, number> {
+  const by = new Map<number, number>();
+  for (const item of cart.items) {
+    const rate = RATES[item.category] ?? 0.2;
+    by.set(rate, round2((by.get(rate) ?? 0) + item.price * rate));
+  }
+  return by;
+}
+
+export function reduced(item: Item): boolean {
+  return (RATES[item.category] ?? 0.2) < 0.2;
+}
`),
  change("src/cart/tax.test.ts", `@@ -12,3 +12,17 @@ describe("the VAT of the cart", () => {
   it("a drink at 20%", () => {
     expect(taxFor({ category: "drink", price: 3 })).toBe(0.6);
   });
+
+  it("bread at 5.5%", () => {
+    expect(taxFor({ category: "bread", price: 2 })).toBe(0.11);
+  });
+
+  it("a pastry at 10%", () => {
+    expect(taxFor({ category: "pastry", price: 4 })).toBe(0.4);
+  });
+
+  it("the total, rounded to the cent", () => {
+    const cart = { items: [{ category: "bread", price: 1.1 }, { category: "drink", price: 3 }] };
+    expect(totalTax(cart)).toBe(0.66);
+    expect(reduced(cart.items[0])).toBe(true);
+  });
 });
`),
  change("src/catalog/rates.ts", `@@ -1,6 +1,4 @@
 /** The categories of the catalog. */
 export type Category = "bread" | "pastry" | "drink";
 
-/** One rate for every item. */
-export const VAT = 0.2;
 export const CURRENCY = "EUR";
`),
];
const links = (path: string, line: number) => change(path, `@@ -${line},5 +${line},5 @@
 
-[Order online](/order-form-2024)
+[Order online](/order)
 
-[Order by phone](/order-form-2024#phone)
+[Order by phone](/order#phone)
`);
const LINK_CHANGES = [links("pages/contact.md", 18), links("pages/hours.md", 9), links("pages/order.md", 4)];

const ALLOW = l("Allow", "Autoriser"), REJECT = l("Reject", "Refuser");
const MODES: { id: string; title: L }[] = [{ id: "normal", title: l("Normal", "Normal") }, { id: "plan", title: l("Plan first", "Plan d'abord") }, { id: "auto", title: l("Accept edits", "Accepter les modifications") }];

/** The example's sessions, the newest first. */
export const DEMO_SESSIONS: readonly DemoSession[] = [
  {
    id: "demo-sourdough", agent: IRIS, title: l("Article: why sourdough keeps longer", "Article : pourquoi le levain se garde plus longtemps"), ago: 0, state: "running",
    items: [
      { kind: "owner", min: 44, text: l("Write an article on how sourdough bread keeps, for the January letter.", "Écris un article sur la conservation du pain au levain pour la lettre de janvier.") },
      { kind: "step", min: 43, tool: "read", title: l("Read the editorial guide", "Lecture de la charte éditoriale"), paths: ["guide/editorial.md"] },
      { kind: "step", min: 43, tool: "search", title: l("Search December's sales", "Recherche dans les ventes de décembre") },
      { kind: "step", min: 42, tool: "read", title: l("Read the sales of week 50", "Lecture des ventes de la semaine 50"), paths: ["sales/2026-w50.csv"] },
      { kind: "step", min: 41, tool: "think", title: l("Outline in three parts", "Plan en trois parties") },
      { kind: "agent", min: 40, text: l(
        "Outline in three parts:\n\n1. **Acidity**: why the crumb stales more slowly\n2. **The crust**: thicker, it keeps the moisture in\n3. **Keeping it at home**: in a cloth, not in plastic\n\nThe figures come from the sales of week 50.",
        "Plan en trois parties :\n\n1. **L'acidité** : pourquoi la mie rassit moins vite\n2. **La croûte** : plus épaisse, elle garde l'humidité\n3. **La conservation à la maison** : dans un linge, pas dans du plastique\n\nLes chiffres viennent des ventes de la semaine 50.") },
      { kind: "owner", min: 5, text: l("Add a box on freezing.", "Ajoute un encadré sur la congélation.") },
      { kind: "step", min: 4, tool: "edit", status: "running", title: l("Write the second part", "Rédaction de la deuxième partie"), paths: ["letters/january/sourdough.md"] },
      { kind: "agent", min: 4, text: l("Box added. The second part is being written.", "Encadré ajouté. La deuxième partie est en cours d'écriture.") },
    ],
    plan: [
      { title: l("Read the guide and the sales", "Lire la charte et les ventes"), status: "done" }, { title: l("Write the first part", "Rédiger la première partie"), status: "done" },
      { title: l("Write the second part", "Rédiger la deuxième partie"), status: "running" }, { title: l("Write the third part", "Rédiger la troisième partie"), status: "pending" },
    ],
  },
  {
    id: "demo-christmas-orders", agent: ADA, title: l("Christmas orders to chase", "Commandes de Noël à relancer"), ago: 8, state: "waiting",
    items: [
      { kind: "owner", min: 6, text: l("Which Christmas orders are still not confirmed?", "Quelles commandes de Noël ne sont pas encore confirmées ?") },
      { kind: "step", min: 5, tool: "read", title: l("Read the order book", "Lecture du carnet de commandes"), paths: ["orders/2026-12.csv"] },
      { kind: "step", min: 4, tool: "search", title: l("Search the orders without a deposit", "Recherche des commandes sans acompte") },
      { kind: "agent", min: 2, text: l(
        "14 orders have no deposit yet, for a total of **1,180 €**:\n\n- 9 Yule logs\n- 3 platters of petits fours\n- 2 tiered cakes\n\nA reminder is ready: it gives the pick-up times and the link to pay the deposit.",
        "14 commandes n'ont pas encore d'acompte, pour un total de **1 180 €** :\n\n- 9 bûches\n- 3 plateaux de petits fours\n- 2 pièces montées\n\nUn rappel est prêt : il donne les horaires de retrait et le lien pour régler l'acompte.") },
    ],
    plan: [
      { title: l("List the orders without a deposit", "Lister les commandes sans acompte"), status: "done" }, { title: l("Write the reminder", "Rédiger le rappel"), status: "done" },
      { title: l("Send the reminder", "Envoyer le rappel"), status: "pending" },
    ],
    ask: { title: l("Send the reminder to the 14 customers", "Envoyer le rappel aux 14 clients"), options: [{ id: "allow", label: ALLOW, kind: "allow" }, { id: "reject", label: REJECT, kind: "reject" }] },
  },
  {
    id: "demo-cart-vat", agent: ARCHITECT, title: l("Cart: 5.5% VAT on bread", "Panier : TVA à 5,5 % sur le pain"), ago: 21, state: "waiting", project: SITE, modes: true,
    git: { branch: "fix/cart-vat", added: 42, removed: 7 },
    changes: CART_CHANGES,
    items: [
      { kind: "owner", min: 15, text: l("Fix the VAT of the cart: bread must be at 5.5%. Open a PR when the tests pass.", "Corriger la TVA du panier : le pain doit passer à 5,5 %. Ouvrir une PR quand les tests passent.") },
      { kind: "step", min: 14, tool: "search", title: l("Search “vat” in src/", "Recherche de « vat » dans src/") },
      { kind: "step", min: 14, tool: "read", title: l("Read src/cart/tax.ts", "Lecture de src/cart/tax.ts"), paths: ["src/cart/tax.ts"] },
      { kind: "step", min: 12, tool: "edit", title: l("Edit src/cart/tax.ts", "Modification de src/cart/tax.ts"), paths: ["src/cart/tax.ts"] },
      { kind: "step", min: 11, tool: "edit", title: l("Edit src/cart/tax.test.ts", "Modification de src/cart/tax.test.ts"), paths: ["src/cart/tax.test.ts"] },
      { kind: "step", min: 10, tool: "edit", title: l("Edit src/catalog/rates.ts", "Modification de src/catalog/rates.ts"), paths: ["src/catalog/rates.ts"] },
      { kind: "agent", min: 9, text: l(
        "The cart applied 20% to every item. The rate now comes from the category: 5.5% for bread, 10% for pastry, 20% for drinks.\n\n```ts\nconst rate = RATES[item.category] ?? 0.2;\nreturn round2(item.price * rate);\n```",
        "Le panier appliquait 20 % à tous les articles. Le taux vient maintenant de la catégorie : 5,5 % pour le pain, 10 % pour la pâtisserie, 20 % pour les boissons.\n\n```ts\nconst rate = RATES[item.category] ?? 0.2;\nreturn round2(item.price * rate);\n```") },
      { kind: "step", min: 3, tool: "execute", title: l("Run npm test (48 passed)", "Lancement de npm test (48 réussis)") },
      { kind: "step", min: 2, tool: "execute", title: l("Run git commit", "Lancement de git commit") },
      { kind: "agent", min: 1, text: l("The tests pass. What is left: push the branch and open the PR.", "Les tests passent. Il reste à pousser la branche et ouvrir la PR.") },
      { kind: "step", min: 0, tool: "execute", status: "pending", title: l("Run git push origin fix/cart-vat", "Lancement de git push origin fix/cart-vat") },
    ],
    plan: [
      { title: l("Find where the VAT is computed", "Trouver où la TVA est calculée"), status: "done" }, { title: l("Take the rate from the category", "Prendre le taux de la catégorie"), status: "done" },
      { title: l("Run the tests", "Lancer les tests"), status: "done" }, { title: l("Push the branch and open the PR", "Pousser la branche et ouvrir la PR"), status: "running" },
    ],
    ask: {
      title: l("Run `git push origin fix/cart-vat`", "Lancer `git push origin fix/cart-vat`"), step: 10,
      options: [{ id: "allow", label: ALLOW, kind: "allow" }, { id: "allow-always", label: l("Always allow git push", "Toujours autoriser git push"), kind: "allow-always" }, { id: "reject", label: REJECT, kind: "reject" }],
    },
  },
  {
    id: "demo-wedding-quote", agent: ADA, title: l("Quote for the Lambert wedding", "Devis pour le mariage Lambert"), ago: 170,
    items: [
      { kind: "owner", min: 10, text: l("Prepare a quote for the Lambert wedding: 3 tiered cakes and 80 rolls.", "Préparer un devis pour le mariage Lambert : 3 pièces montées et 80 petits pains.") },
      { kind: "step", min: 8, tool: "read", title: l("Read the price list", "Lecture de la grille de prix"), paths: ["prices/2026.md"] },
      { kind: "agent", min: 0, text: l("The quote is ready: 3 tiered cakes and 80 rolls, **642 €** with delivery on Saturday morning.", "Le devis est prêt : 3 pièces montées et 80 petits pains, **642 €** avec la livraison samedi matin.") },
    ],
  },
  {
    id: "demo-morning", agent: ADA, title: l("Morning briefing", "Point du matin"), ago: 290,
    items: [
      { kind: "owner", min: 1, text: l("Morning briefing", "Point du matin") },
      { kind: "agent", min: 0, text: l("Three orders to prepare today and one delivery at 10 am. Nothing else waits.", "Trois commandes à préparer aujourd'hui et une livraison à 10 h. Rien d'autre n'attend.") },
    ],
  },
  {
    id: "demo-broken-links", agent: ARCHITECT, title: l("Broken links of the site", "Liens cassés du site"), ago: 380, project: SITE, git: { branch: "main", added: 6, removed: 6 },
    changes: LINK_CHANGES,
    items: [
      { kind: "owner", min: 20, text: l("Check the links of the site.", "Vérifier les liens du site.") },
      { kind: "step", min: 15, tool: "fetch", title: l("Fetch the 42 pages of the site", "Lecture des 42 pages du site") },
      { kind: "step", min: 10, tool: "edit", title: l("Edit 3 pages", "Modification de 3 pages"), paths: ["pages/hours.md", "pages/contact.md", "pages/order.md"] },
      { kind: "agent", min: 0, text: l("3 links were broken, all three to the old order form. They now point to the new one.", "3 liens étaient cassés, tous vers l'ancien formulaire de commande. Ils pointent maintenant vers le nouveau.") },
    ],
  },
  {
    id: "demo-new-year-menu", agent: IRIS, title: l("New Year's Eve menu", "Menu de la Saint-Sylvestre"), ago: 17 * 60 + 40, days: 1,
    items: [
      { kind: "owner", min: 20, text: l("Propose a New Year's Eve menu.", "Proposer un menu pour la Saint-Sylvestre.") },
      { kind: "agent", min: 0, text: l("Three set menus, at 24 €, 32 € and 45 €. The prices are still to confirm.", "Trois formules, à 24 €, 32 € et 45 €. Les prix restent à valider.") },
    ],
  },
  {
    id: "demo-flour-order", agent: ADA, title: l("January flour order", "Commande de farine de janvier"), ago: 11 * 60 + 5, days: 1,
    items: [
      { kind: "owner", min: 10, text: l("Prepare the flour order for January.", "Préparer la commande de farine de janvier.") },
      { kind: "agent", min: 0, text: l("The order form is ready: 600 kg of T65 and 150 kg of rye.", "Le bon de commande est prêt : 600 kg de T65 et 150 kg de seigle.") },
    ],
  },
  {
    id: "demo-app-icons", agent: ARCHITECT, title: l("Icons of the ordering app", "Icônes de l'app de commande"), ago: 16 * 60 + 20, days: 4, project: APP, git: { branch: "feat/icons", added: 118, removed: 12 },
    items: [
      { kind: "owner", min: 30, text: l("Redraw the icons of the ordering app.", "Redessiner les icônes de l'app de commande.") },
      { kind: "agent", min: 0, text: l("The eight icons are redrawn, on the branch feat/icons.", "Les huit icônes sont redessinées, sur la branche feat/icons.") },
    ],
  },
];

/** The answer played to a text sent, piece by piece. */
const ANSWER = l(
  "Noted. Here is what comes next:\n\n1. Read what the workspace already knows on the subject\n2. Prepare a **first version**\n3. Show it here before anything is sent\n\nThis is an example: nothing is run on this machine.",
  "C'est noté. Voici la suite :\n\n1. Lire ce que l'espace de travail sait déjà sur le sujet\n2. Préparer une **première version**\n3. La montrer ici avant tout envoi\n\nCeci est un exemple : rien n'est lancé sur cette machine.");
const STEP = l("Read the knowledge of the workspace", "Lecture du savoir de l'espace de travail");
const AFTER_ALLOW = l("Done.", "C'est fait.");
const AFTER_REJECT = l("Understood, nothing was done.", "Compris, rien n'a été fait.");
const GOING_ON = l(" It keeps well for four to five days.", " Il se garde bien quatre à cinq jours.");

interface Held extends SessionView { queue: string[]; timers: Set<ReturnType<typeof setTimeout>> }

export function sessionsDemo(o: SessionsDemoOptions = {}): SessionsSource {
  const lang = () => o.lang?.() ?? "en";
  const now = o.now ?? (() => Date.now());
  const tick = o.tick ?? 45;
  const iso = (minAgo: number) => new Date(now() - minAgo * 60_000).toISOString();
  const born = now();
  let made = 0;
  const held = new Map<string, Held>();
  const order: string[] = [];
  const subs = new Map<string, Set<SessionStreamHandlers>>();
  /** The running sessions whose few more words were played. */
  const went = new Set<string>();
  /** When a session was last active: today (`ago` minutes before now), or a time of day some days before. */
  const lastAt = (d: DemoSession): number => {
    const day = new Date(born); day.setHours(0, 0, 0, 0);
    if (d.days) { day.setDate(day.getDate() - d.days); return day.getTime() + d.ago * 60_000; }
    return d.state ? born - d.ago * 60_000 : Math.max(born - d.ago * 60_000, Math.min(born, day.getTime() + 60_000));
  };
  const hold = (d: DemoSession): Held => {
    const L = lang(), last = lastAt(d);
    const items: SessionItem[] = d.items.map((it, i) => {
      const at = new Date(last - it.min * 60_000).toISOString(), id = `${d.id}-${i + 1}`;
      return it.kind === "step"
        ? { kind: "step", id, at, title: it.title[L], status: it.status ?? "done", ...(it.tool ? { tool: it.tool } : {}), ...(it.paths ? { paths: it.paths } : {}) }
        : { kind: it.kind, id, at, text: it.text[L] };
    });
    return {
      session: {
        id: d.id, space: SPACE, agent: d.agent, title: d.title[L], at: new Date(last).toISOString(),
        ...(d.project ? { project: d.project } : {}), ...(d.state ? { state: d.state } : {}), ...(d.git ? { git: d.git } : {}),
      },
      items,
      ...(d.plan ? { plan: d.plan.map(p => ({ title: p.title[L], status: p.status })) } : {}),
      ...(d.ask ? { ask: { id: `${d.id}-ask`, title: d.ask.title[L], ...(d.ask.step !== undefined ? { step: `${d.id}-${d.ask.step + 1}` } : {}), options: d.ask.options.map(x => ({ id: x.id, kind: x.kind, label: x.label[L] })) } } : {}),
      ...(d.modes ? { modes: { current: "normal", available: MODES.map(m => ({ id: m.id, title: m.title[L] })) } } : {}),
      queue: [], timers: new Set(),
    };
  };
  for (const d of DEMO_SESSIONS) { held.set(d.id, hold(d)); order.push(d.id); }

  const ok = <T>(x: () => T) => new Promise<T>((yes, no) => setTimeout(() => { try { yes(structuredClone(x())); } catch (e) { no(e); } }, 0));
  const one = (id: string): Held => { const h = held.get(id); if (!h) throw new AltaError(404, "unknown session"); return h; };
  const view = (h: Held): SessionView => ({ session: h.session, items: h.items, ...(h.plan ? { plan: h.plan } : {}), ...(h.ask ? { ask: h.ask } : {}), ...(h.modes ? { modes: h.modes } : {}) });
  /** One event: applied to what is held, then sent to every stream open on the session. */
  const emit = (h: Held, e: SessionEvent) => {
    h.session = { ...h.session, at: new Date(now()).toISOString() };
    if (e.event === "item") { const i = h.items.findIndex(x => x.id === e.item.id); if (i < 0) h.items = [...h.items, e.item]; else h.items = h.items.map((x, j) => (j === i ? e.item : x)); }
    else if (e.event === "delta") h.items = h.items.map(x => (x.id === e.id && x.kind === "agent" ? { ...x, text: x.text + e.text } : x));
    else if (e.event === "plan") h.plan = e.plan;
    else if (e.event === "ask") { if (e.ask) h.ask = e.ask; else delete h.ask; }
    else if (e.event === "modes") h.modes = e.modes;
    else if (e.event === "state") { const s = { ...h.session }; if (e.state) s.state = e.state; else delete s.state; h.session = s; }
    for (const on of subs.get(h.session.id) ?? []) on.event(structuredClone(e));
  };
  /** Plays events one tick apart; `then` after the last. */
  const play = (h: Held, events: (() => SessionEvent)[], then?: () => void) => {
    const next = (i: number) => {
      if (i >= events.length) { then?.(); return; }
      const t = setTimeout(() => { h.timers.delete(t); emit(h, events[i]()); next(i + 1); }, tick);
      h.timers.add(t);
    };
    next(0);
  };
  const pieces = (text: string) => text.match(/\S+\s*|\s+/g) ?? [];
  const nid = (h: Held) => `${h.session.id}-${h.items.length + 1}-${++made}`;
  /** The words of an agent, piece by piece. */
  const say = (h: Held, text: string): (() => SessionEvent)[] => {
    const id = nid(h);
    return [() => ({ event: "item", item: { kind: "agent", id, at: iso(0), text: "" } }), ...pieces(text).map(p => (): SessionEvent => ({ event: "delta", id, text: p }))];
  };
  /** The end of a turn: the next text of the queue starts its own. */
  const ended = (h: Held) => {
    emit(h, { event: "state", state: null });
    const next = h.queue.shift();
    if (next !== undefined) turn(h, next);
  };
  /** One turn: the owner's words, a step, the answer, the end. */
  const turn = (h: Held, text: string) => {
    const step = nid(h);
    emit(h, { event: "item", item: { kind: "owner", id: nid(h), at: iso(0), text } });
    emit(h, { event: "state", state: "running" });
    play(h, [
      () => ({ event: "item", item: { kind: "step", id: step, at: iso(0), title: STEP[lang()], status: "running", tool: "read" } }),
      () => ({ event: "item", item: { kind: "step", id: step, at: iso(0), title: STEP[lang()], status: "done", tool: "read" } }),
      ...say(h, ANSWER[lang()]),
    ], () => ended(h));
  };
  const checked = (text: unknown): string => {
    if (typeof text !== "string" || !text.trim()) throw new AltaError(400, "text needed");
    if (text.length > SESSION_TEXT_MAX) throw new AltaError(400, "text too long");
    return text;
  };

  return {
    list: (space, q = {}) => ok(() => {
      if (space !== SPACE) return { sessions: [], support: "full" as const };
      const rows = order.map(id => held.get(id)!.session).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
        .filter(r => (!q.agent || agentKey(r.agent) === agentKey(q.agent)) && (!q.project || r.project?.id === q.project));
      const from = q.cursor ? Number(q.cursor) || 0 : 0, n = Math.min(200, Math.max(1, q.n ?? 50));
      return { sessions: rows.slice(from, from + n), support: "full" as const, ...(from + n < rows.length ? { next: String(from + n) } : {}) };
    }),
    start: a => ok(() => {
      const text = checked(a.text);
      const agent = [ADA, IRIS, ARCHITECT].find(x => agentKey(x) === agentKey(a.agent)) ?? { ...a.agent, title: a.agent.agent };
      const project = [SITE, APP].find(p => p.id === a.project);
      const id = `demo-new-${++made}`;
      const h: Held = { session: { id, space: a.space, agent, title: text.split(/\s+/).slice(0, 8).join(" ").slice(0, 80), at: iso(0), ...(project ? { project } : {}) }, items: [], queue: [], timers: new Set() };
      held.set(id, h); order.unshift(id);
      turn(h, text);
      return h.session;
    }),
    read: id => ok(() => view(one(id))),
    send: (id, text) => ok(() => {
      const h = one(id), t = checked(text);
      if (h.session.state === "running") h.queue.push(t); else turn(h, t);
    }),
    answer: (id, ask, option) => ok(() => {
      const h = one(id);
      const picked = h.ask?.id === ask ? h.ask.options.find(x => x.id === option) : undefined;
      if (!h.ask || !picked) throw new AltaError(409, "ask gone");
      const step = h.ask.step ? h.items.find(x => x.id === h.ask!.step) : undefined;
      const allowed = picked.kind === "allow" || picked.kind === "allow-always";
      emit(h, { event: "ask", ask: null });
      emit(h, { event: "state", state: "running" });
      play(h, [
        ...(step?.kind === "step" ? [(): SessionEvent => ({ event: "item", item: { ...step, status: allowed ? "done" : "failed" } })] : []),
        ...(allowed && h.plan ? [(): SessionEvent => ({ event: "plan", plan: h.plan!.map(p => ({ ...p, status: "done" as const })) })] : []),
        ...say(h, (allowed ? AFTER_ALLOW : AFTER_REJECT)[lang()]),
      ], () => ended(h));
    }),
    setMode: (id, mode) => ok(() => {
      const h = one(id);
      if (!h.modes?.available.some(m => m.id === mode)) throw new AltaError(400, "unknown mode");
      const modes: SessionModes = { ...h.modes, current: mode };
      emit(h, { event: "modes", modes });
      return modes;
    }),
    stop: id => ok(() => {
      const h = one(id);
      for (const t of h.timers) clearTimeout(t);
      h.timers.clear();
      if (h.session.state === "running") ended(h);
    }),
    rename: (id, title) => ok(() => {
      const h = one(id);
      const name = title.replace(/\s+/g, " ").trim().slice(0, 200);
      if (!name) throw new AltaError(400, "title: one line");
      h.session = { ...h.session, title: name };
      emit(h, { event: "state", state: h.session.state ?? null, title: name });
    }),
    close: id => ok(() => {
      const h = one(id);
      for (const t of h.timers) clearTimeout(t);
      h.timers.clear();
      held.delete(id);
      const i = order.indexOf(id);
      if (i >= 0) order.splice(i, 1);
    }),
    events: (id, on) => {
      const set = subs.get(id) ?? new Set<SessionStreamHandlers>();
      subs.set(id, set); set.add(on);
      const t = setTimeout(() => {
        if (!set.has(on)) return;
        on.open?.();
        // The session that runs goes on while someone watches: a few more words of its last answer.
        const h = held.get(id), last = h?.items.at(-1);
        if (h && h.session.state === "running" && !went.has(id) && last?.kind === "agent") {
          went.add(id);
          play(h, pieces(GOING_ON[lang()]).map(p => (): SessionEvent => ({ event: "delta", id: last.id, text: p })));
        }
      }, 0);
      return () => { clearTimeout(t); set.delete(on); };
    },
    changes: (id, file) => ok(() => {
      const h = one(id);
      if (!h.session.git) return { branch: null, files: [] };
      const changes = DEMO_SESSIONS.find(d => d.id === id)?.changes ?? [];
      return {
        branch: h.session.git.branch, files: changes.map(c => ({ path: c.path, added: c.added, removed: c.removed })),
        ...(file !== undefined ? { patch: changes.find(c => c.path === file)?.patch ?? "" } : {}),
      };
    }),
    mode: () => "demo",
  };
}
