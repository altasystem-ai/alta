// One email of this flow, made the same way twice: by the step lay out, which shows it to the owner, and by the step
// send, which sends it. The owner so reads what leaves: the address, the subject, the text and the footer. The footer is
// added here, never left to the agent: the sender's name and company, the company's postal address, and one line to stop.
import { address } from "./lib.mjs";

export const MAX_BODY = 1500;
const STOP = {
  en: "Not the right moment? A reply with \"stop\" and no other email will come.",
  fr: "Pas le bon moment ? Une réponse avec « stop » et aucun autre email ne suivra.",
};
export const oneLine = s => String(s ?? "").replace(/[\r\n]+/g, " ").trim();

/** Who signs, from the block sender the agent copied: { from, name, company, postal, lang }. */
export const senderOf = s => ({
  from: address(s?.address), name: oneLine(s?.name).slice(0, 80), company: oneLine(s?.company).slice(0, 80),
  postal: oneLine(s?.postal).slice(0, 200), lang: s?.language === "fr" ? "fr" : "en",
});

/**
 * An email the agent wrote, held to what the step check accepted today (`todo`): { to, first, follow, subject, body,
 * text } or, with `why`, the reason it cannot leave, in the two languages. `text` is the whole body, footer included.
 */
export function emailOf(e, todo, who) {
  const to = address(e?.to);
  const follow = to ? (todo.followUps ?? []).find(t => t.to === to) : undefined;
  const first = to ? (todo.fresh ?? []).find(t => t.to === to) : undefined;
  const subject = oneLine(follow ? `Re: ${String(follow.subject ?? "").replace(/^re:\s*/i, "")}` : e?.subject).slice(0, 140);
  const body = String(e?.body ?? "").trim();
  const why = !to ? { en: "not an address", fr: "pas une adresse" }
    : !first && !follow ? { en: "an address the step check did not accept today", fr: "une adresse que l'étape check n'a pas acceptée aujourd'hui" }
    : !subject ? { en: "no subject", fr: "pas d'objet" }
    : !body || body.length > MAX_BODY ? { en: `a body of 1 to ${MAX_BODY} characters`, fr: `un texte de 1 à ${MAX_BODY} caractères` }
    : undefined;
  const foot = ["--", [who.name, who.company].filter(Boolean).join(", "), who.postal, "", STOP[who.lang]].join("\n");
  return { to, first, follow, subject, body, text: `${body}\n\n${foot}`, why };
}
