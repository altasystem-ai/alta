// Pack files into a deterministic archive: the same files always give the same digests.
import { pack, treeDigest } from "@altasystem/sdk";

const files = [
  { path: "chart.json", bytes: new TextEncoder().encode('{ "schema": "alta.chart/0.1" }\n') },
  { path: "README.md", bytes: new TextEncoder().encode("# My chart\n") },
];

const packed = pack(files);
console.log(packed.files.map(f => f.path).join(", "));
console.log("tree:", packed.tree === treeDigest(files));
console.log("same archive twice:", pack(files).sha256 === packed.sha256);
