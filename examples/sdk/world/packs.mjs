// A universe pack as a folder: the files `alta world new universe` writes, assembled into one pack and split back.
import { assemblePack, packFileOf, scaffold, splitPack } from "@altasystem/sdk/world";
import { validate } from "@altasystem/sdk";

const files = Object.fromEntries(scaffold("universe", { id: "my-world" }).map(f => [f.path, JSON.parse(f.content)]));
const pack = assemblePack(name => files[name]);
console.log(pack.schema, validate(pack).ok);
console.log(Object.keys(splitPack(pack)).sort().join(", "));
console.log(packFileOf("art.avatar.size"));
