// Puts the questions to one assistant through its API, and marks each answer that names the brand. The questions and
// the answers stay in the run's folder; the key is the step's secret, never written or printed.
import { join } from "node:path";
import { call, done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";

const fold = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const found = (text, names) => names.filter(n => n && fold(text).includes(fold(n)));
const SYSTEM = "Answer as you would answer anyone asking this. Name the brands and sites you would recommend.";

const ASSISTANTS = {
  openai: { secret: "OPENAI_API_KEY", model: process.env.FLOW_OPENAI_MODEL || "gpt-4.1-mini",
    ask: async (key, model, q) => {
      const r = await call("https://api.openai.com/v1/chat/completions", { method: "POST", headers: { authorization: `Bearer ${key}` },
        body: { model, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: q }] } });
      return r.ok ? { text: r.data?.choices?.[0]?.message?.content ?? "", sources: [] } : { error: r.error, said: r.said };
    } },
  anthropic: { secret: "ANTHROPIC_API_KEY", model: process.env.FLOW_ANTHROPIC_MODEL || "claude-opus-5-5",
    // No SDK in a flow's folder: the Messages API over HTTP. Server-side fallbacks answer a refused request.
    ask: async (key, model, q) => {
      const r = await call("https://api.anthropic.com/v1/messages", { method: "POST",
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-beta": "server-side-fallback-2026-07-01" },
        body: { model, max_tokens: 4000, system: SYSTEM, fallbacks: "default", output_config: { effort: "low" }, messages: [{ role: "user", content: q }] } });
      if (!r.ok) return { error: r.error, said: r.said };
      if (r.data?.stop_reason === "refusal") return { error: "the assistant declined to answer", said: { en: "the assistant declined to answer", fr: "l'assistant a refusé de répondre" } };
      return { text: (r.data?.content ?? []).filter(b => b.type === "text").map(b => b.text).join("\n"), sources: [] };
    } },
  perplexity: { secret: "PERPLEXITY_API_KEY", model: process.env.FLOW_PERPLEXITY_MODEL || "sonar",
    ask: async (key, model, q) => {
      const r = await call("https://api.perplexity.ai/chat/completions", { method: "POST", headers: { authorization: `Bearer ${key}` },
        body: { model, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: q }] } });
      return r.ok ? { text: r.data?.choices?.[0]?.message?.content ?? "", sources: [].concat(r.data?.citations ?? r.data?.search_results?.map(s => s.url) ?? []).slice(0, 20) } : { error: r.error, said: r.said };
    } },
};

export async function askAll(id, name) {
  const a = ASSISTANTS[id];
  const input = step();
  const list = readJson(fileIn(input.reads.questions, "questions.json") ?? fail("questions.json is missing.", "questions.json manque."));
  const questions = (list.questions ?? []).filter(q => q && typeof q.text === "string" && q.text.trim()).slice(0, 25);
  if (!questions.length) fail("The list of questions is empty.", "La liste des questions est vide.");
  const brand = [].concat(list.brand ?? []), competitors = [].concat(list.competitors ?? []);
  const key = secret(a.secret);
  const answers = [];
  let whyNot = null;
  for (const q of questions) {
    const r = await a.ask(key, a.model, q.text.slice(0, 1000));
    if (r.error) whyNot ??= r.said;
    answers.push(r.error ? { id: q.id, question: q.text, error: r.error }
      : { id: q.id, question: q.text, text: r.text, cited: found(r.text, brand).length > 0, competitors: found(r.text, competitors), sources: r.sources });
  }
  const failed = answers.filter(x => x.error);
  if (failed.length === answers.length) fail(`${name} answered no question: ${whyNot.en}`, `${name} n'a répondu à aucune question : ${whyNot.fr}`);
  writeJson(join(folder(input.writes[Object.keys(input.writes)[0]]), "answers.json"), { assistant: name, model: a.model, at: new Date().toISOString(), answers });
  done(`${name}: ${answers.filter(x => x.cited).length} of ${answers.length - failed.length} answers cite the brand${failed.length ? `, ${failed.length} without an answer` : ""}`, `${name} : ${answers.filter(x => x.cited).length} réponses sur ${answers.length - failed.length} citent la marque${failed.length ? `, ${failed.length} sans réponse` : ""}`);
}
