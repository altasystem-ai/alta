// Sound between the game page and the player's own machine, for the executors that record (`capture: "audio"`) or
// speak. Local only: a hosted machine, or a machine without sound, answers 409 before the body is read.
//
//   POST /api/capture/:planId   { audio: <base64 WAV>, type: "audio/wav" }  → { planId, executor, recorded: { seconds, bytes } }
//        The recording of a plan card, before its agreement. Refused: more than 2 MB (413), more than 30 s, not a PCM
//        WAV (400), a plan that records nothing or is unknown, used or expired (409, 404). It is written to a 0600 file
//        of this process and deleted when the run ends, when the plan expires, or when another recording replaces it.
//        The body is JSON like every POST of this server (the token, Host, Origin and type checks stay the same).
//   GET  /api/capture/said/:id  → { type: "audio/wav", audio: <base64> }, once: a line a voice said (voice.say).
//
// Nothing here is logged, saved or sent anywhere: no recording, no transcript.

import { readBody, send } from "../http.mjs";
import { HOSTED, describeHost } from "../lib/mode.mjs";
import { keepRecording, MAX_BYTES, recordingProblem, takeSaid, wavInfo } from "../lib/audio.mjs";
import { engine } from "../runs/index.mjs";

/** The JSON body: base64 grows by a third, and a little room for the field names. */
const BODY_LIMIT = Math.ceil(MAX_BYTES * 4 / 3) + 1024;
const B64 = /^[A-Za-z0-9+/]*={0,2}$/;

/** Why sound cannot come here, or null. */
export function noSound(host = describeHost()) {
  if (HOSTED || host?.mode === "hosted") return { error: "unsupported", reason: "hosted", detail: "a hosted machine does not take recordings" };
  if (host && !(host.has ?? []).includes("audio")) return { error: "unsupported", reason: "needs", detail: "this machine has no sound" };
  return null;
}

export default [
  {
    method: "POST", path: "/api/capture/:planId", handler: async (req, res, url, { planId }) => {
      const no = noSound();
      if (no) return send(res, 409, no);
      let b;
      try { b = await readBody(req, BODY_LIMIT); } catch (e) {
        return e?.status === 413 ? send(res, 413, { error: "too large", problems: [`a recording is ${MAX_BYTES / 1024 / 1024} MB at most`] }) : send(res, 400, { error: "bad json" });
      }
      if (b?.type !== "audio/wav" || typeof b?.audio !== "string" || !B64.test(b.audio)) return send(res, 400, { error: "bad recording", problems: ["send { audio: <base64 WAV>, type: \"audio/wav\" }"] });
      const buf = Buffer.from(b.audio, "base64");
      if (buf.length > MAX_BYTES) return send(res, 413, { error: "too large", problems: [`a recording is ${MAX_BYTES / 1024 / 1024} MB at most`] });
      const info = wavInfo(buf);
      const problem = recordingProblem(buf, info);
      if (problem) return send(res, 400, { error: "bad recording", problems: [problem] });
      try {
        return send(res, 200, await engine.attach(planId, await keepRecording(buf, info)));
      } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: "server error" }); }
    },
  },
  {
    method: "GET", path: "/api/capture/said/:id", handler: async (req, res, url, { id }) => {
      const no = noSound();
      if (no) return send(res, 409, no);
      const buf = /^[0-9a-f]{24}$/.test(id) ? await takeSaid(id) : null;
      return buf ? send(res, 200, { type: "audio/wav", audio: buf.toString("base64") }) : send(res, 404, { error: "nothing to play" });
    },
  },
];
