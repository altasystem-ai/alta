// flow-secret { name }: a secret a flow's service names (alta-flow-0.1 §7) is in the secrets file of the flows of its
// space, which every engine reads (the server's own environment is not the worker's: it proves nothing). Read only: whether it is there, never its value, nor whether the service
// accepts it.
import { secretKept } from "../flows/doers.mjs";

export default async function flowSecret(k, env, via = "") {
  const name = String(k.name ?? "");
  if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(name)) return { status: "unverifiable", detail: "flow-secret: not the name of a secret" };
  return secretKept(name, k.space ?? env?.space) ? { status: "pass", detail: `${name} is set${via}` } : { status: "fail", detail: `${name} is not set${via}` };
}
