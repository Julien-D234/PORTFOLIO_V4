// À lancer après `npm run build` : vérifie que Tailwind a bien généré les utilitaires.
import fs from "node:fs";
import path from "node:path";

const dir = path.join(".next", "static");
const css = fs
  .readdirSync(dir, { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".css"))
  .map((f) => fs.readFileSync(path.join(dir, f), "utf8"))
  .join("\n");

const expected = [".flex{", ".min-h-dvh{", ".p-6{", ".text-\\[13px\\]{", ".bg-\\(--acc\\){", ".text-\\(--on-acc\\){", ".deck-track{"];
const missing = expected.filter((c) => !css.includes(c));
if (missing.length > 0) {
  console.error(`CSS généré incomplet (Tailwind inactif ?). Classes absentes : ${missing.join(" ")}`);
  process.exit(1);
}
console.log(`CSS généré OK (${css.length} caractères).`);
