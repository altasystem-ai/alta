// Where the pages that make an agent read from: the owner's server, with the token this tab keeps. The example without
// a server makes no agent: the card that starts one is not shown there.
import { agentsSource, flowsSource } from "@altasystem/ui-core";
import { takeToken } from "../journey/session";

export const drafts = agentsSource({ token: () => takeToken() });
export const flows = flowsSource({ token: () => takeToken() });
/** The flow that makes a skill from books, videos and articles, and the chart that brings it. */
export const LEARN_FLOW = "learn-topic", LEARN_CHART = "library";
