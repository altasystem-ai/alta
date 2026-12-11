'use strict';
// What Alta OS's server may do when the Mac app starts it. The ONE place to change it.
//
// The owner decided (5 December 2026) that the actions are on by default in the built app, so Setup can install for
// real. Each action still shows its plan card and runs only after the person agrees.
//
//   ACTIONS_ON = true   the built app starts its server with --allow-ask --allow-setup --allow-install --allow-flows
//   ACTIONS_ON = false  only --allow-ask
//
// --allow-flows: the Flows page may start, answer and cancel runs and approve a flow's scripts (reading never needs it).
//
// `npm run app` (from a checkout, on a developer's Mac) never turns them on by itself: it needs `-- --actions`.

const ACTIONS_ON = true;

const ASK = ['--allow-ask'];
const ACTIONS = ['--allow-ask', '--allow-setup', '--allow-install', '--allow-flows'];

/** The capability flags of the server, for a built app or a run from a checkout. */
function capabilityFlags({ packaged, argv = [] }) {
  if (argv.includes('--no-actions')) return ASK;
  if (packaged) return ACTIONS_ON ? ACTIONS : ASK;
  return argv.includes('--actions') ? ACTIONS : ASK;
}

module.exports = { ACTIONS_ON, ASK, ACTIONS, capabilityFlags };
