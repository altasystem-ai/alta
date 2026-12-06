// For a fake written in sh (a name node will not run, such as install-alta-os.sh): `node log-call.mjs <bin> [args…]`
// writes the call to the journal, like every other fake (fake.mjs).
import { logCall } from "./fake.mjs";

const [bin, ...argv] = process.argv.slice(2);
logCall(bin, argv);
