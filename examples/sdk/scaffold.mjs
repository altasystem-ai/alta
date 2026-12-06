// The files `alta new` writes, without writing them: a valid start for each genre.
import { GENRES, scaffold, validate } from "@altasystem/sdk";

console.log(GENRES.join(", "));
for (const f of scaffold("quest-pack", { id: "my-pack" })) {
  const doc = JSON.parse(f.content);
  console.log(f.path, doc.schema, validate(doc).ok);
}
