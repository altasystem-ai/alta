// flow-secret { name }: a secret a flow's service names (alta-flow-0.1 §7) is set on this machine: in the environment of
// the server, or in the flows' secrets file. Read only: whether it is there, never its value, nor whether the service
// accepts it.
import { secretSet } from "../flows/doers.mjs";

export default async function flowSecret(k, env, via = "") {
  const name = String(k.name ?? "");
  if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(name)) return { status: "unverifiable", detail: "flow-secret: not the name of a secret" };
  return secretSet(name) ? { status: "pass", detail: `${name} is set${via}` } : { status: "fail", detail: `${name} is not set${via}` };
}
