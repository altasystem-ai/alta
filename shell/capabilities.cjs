'use strict';
// What the game's buttons may do in the Mac app. The ONE place to change it.
//
// The owner decided (5 December 2026, docs/DO-IT.md §8 decision 2) that the "Do it" buttons act by default in the
// app, once the first real test with him is done. The app built for that test ships them on, so the guide can install
// the base of the Mac while he plays. Each action still shows its plan card and runs only after the player agrees.
//
//   ACTIONS_ON = true   the built app starts its server with --allow-ask --allow-setup --allow-install
//   ACTIONS_ON = false  only --allow-ask (send a prepared message to an agent), as play.sh does today
//
// `npm run app` (the app run from a checkout, on a developer's Mac) never turns them on by itself: it needs
// `npm run app -- --actions`.

const ACTIONS_ON = true;

const ASK = ['--allow-ask'];
const ACTIONS = ['--allow-ask', '--allow-setup', '--allow-install'];

/** The capability flags of the server, for a built app or a run from a checkout. */
function capabilityFlags({ packaged, argv = [] }) {
  if (argv.includes('--no-actions')) return ASK;
  if (packaged) return ACTIONS_ON ? ACTIONS : ASK;
  return argv.includes('--actions') ? ACTIONS : ASK;
}

module.exports = { ACTIONS_ON, ASK, ACTIONS, capabilityFlags };
