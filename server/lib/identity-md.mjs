// The Daemon's name in the runtime's own files: the parser lives with the runtime's adapter (runtimes/<id>/), which
// knows where its files are. This module hands the machine's runtime's one to the server and its tests.

import { helpers } from "../runtimes/index.mjs";

const md = helpers().identityMd ?? {};
export const { identityPath, configPath, cleanName, isDefaultName, nameInText, setName, putBack, identityMdName, configName, daemonName } = md;
