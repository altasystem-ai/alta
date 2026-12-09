// The files `alta world new` writes, without writing them: a valid start for each genre of Alta World content.
// Importing "@altasystem/sdk/world" registers the game's formats: `validate` then reads them.
import { GENRES, scaffold } from "@altasystem/sdk/world";
import { validate } from "@altasystem/sdk";

console.log(GENRES.join(", "));
for (const f of scaffold("quest-pack", { id: "my-pack" })) {
  const doc = JSON.parse(f.content);
  console.log(f.path, doc.schema, validate(doc).ok);
}
