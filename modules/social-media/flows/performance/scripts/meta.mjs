// Meta's Graph API (Instagram and Facebook pages), read only, with the token of the step's service in a header, never
// in an address or a log.
import { call } from "./lib.mjs";

export const GRAPH = `https://graph.facebook.com/${/^v\d+\.\d+$/.test(process.env.FLOW_META_GRAPH_VERSION ?? "") ? process.env.FLOW_META_GRAPH_VERSION : "v23.0"}`;

/** GET a path of the Graph API with query fields. */
export const graphGet = (token, path, query = {}) =>
  call(`${GRAPH}/${path}?${new URLSearchParams(query)}`, { headers: { authorization: `Bearer ${token}` } });
