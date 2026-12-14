// Meta's Graph API (the Marketing API and Instagram), with the token of the step's service in a header, never in an
// address or a log.
import { call } from "./lib.mjs";

export const GRAPH = `https://graph.facebook.com/${/^v\d+\.\d+$/.test(process.env.FLOW_META_GRAPH_VERSION ?? "") ? process.env.FLOW_META_GRAPH_VERSION : "v23.0"}`;

/** GET a path of the Graph API with query fields. */
export const graphGet = (token, path, query = {}) =>
  call(`${GRAPH}/${path}?${new URLSearchParams(query)}`, { headers: { authorization: `Bearer ${token}` } });

/** POST a form to a path of the Graph API. */
export const graphPost = (token, path, form) =>
  call(`${GRAPH}/${path}`, { method: "POST", headers: { authorization: `Bearer ${token}` }, form });

/** An ad account id as the API names it: act_<digits>, or undefined. */
export function adAccount(id) {
  const m = /^(?:act_)?(\d{5,20})$/.exec(String(id ?? "").trim());
  return m ? `act_${m[1]}` : undefined;
}
