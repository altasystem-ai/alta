// The local model a runtime thinks with on this machine, as the engine's part `mind` picks it (engine/lib/alta_machine.py
// `local_model_for_ram`): ALTA_LOCAL_MODEL, else qwen3:14b from 32 GB of memory, qwen3:8b from 16 GB, qwen3:4b below
// (the memory of the machine as the server describes it). Shared by the OpenClaw bind (exec/mind-bind.mjs) and the
// model an agent whose mind need is bound to `local` is given (server/runtimes/render-input.mjs, RFC 0028 §5).

import { machineOf } from "./mode.mjs";

/** The local model's name ("qwen3:8b"), never a path or a command. */
export function localModel(env = process.env, mem = machineOf().memory ?? 0) {
  const asked = String(env.ALTA_LOCAL_MODEL ?? "");
  if (/^[a-z0-9][a-z0-9._/-]{0,80}(:[A-Za-z0-9._-]{1,40})?$/.test(asked)) return asked;
  const gb = Math.floor(mem / 1073741824);
  return gb >= 32 ? "qwen3:14b" : gb >= 16 ? "qwen3:8b" : "qwen3:4b";
}
