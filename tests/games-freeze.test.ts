import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { OPTIONS as refreshOptions, POST as refresh } from "@/app/api/v1/games/[slug]/refresh/route";
import { OPTIONS as startOptions, POST as start } from "@/app/api/v1/games/[slug]/start/route";
import { OPTIONS as statsOptions, POST as stats } from "@/app/api/v1/games/[slug]/stats/route";
import { GAMES_ENABLED } from "@/lib/features";

const app = path.join(process.cwd(), "src/app");
const files = fs
  .readdirSync(app, { recursive: true, encoding: "utf8" })
  .map((f) => f.replaceAll("\\", "/"))
  .filter((f) => /(^|\/)games\//.test(f) && /\/(page\.tsx|route\.ts)$/.test(f));

describe("gel des mini-jeux", () => {
  it("les jeux sont désactivés", () => {
    expect(GAMES_ENABLED).toBe(false);
  });

  it("chaque page et route de jeux est couverte", () => {
    expect(files.length).toBeGreaterThanOrEqual(13);
  });

  it.each(files)("%s : chaque point d'entrée passe par l'interrupteur avant la base", (f) => {
    const src = fs.readFileSync(path.join(app, f), "utf8");
    const entries = src.split(/export (?:default )?async function /).slice(1);
    expect(entries.length).toBeGreaterThan(0);
    for (const body of entries) {
      const gate = body.indexOf("!GAMES_ENABLED");
      const db = body.indexOf("getDb()");
      expect(gate).toBeGreaterThan(-1);
      if (db >= 0) expect(gate).toBeLessThan(db);
      if (f.includes("admin/")) {
        const auth = body.search(/requireAdmin\(|requireApi\("admin"\)|adminPost\(/);
        expect(auth).toBeGreaterThan(-1);
        expect(auth).toBeLessThan(gate);
      }
    }
  });

  it.each([
    ["start POST", start],
    ["start OPTIONS", startOptions],
    ["stats POST", stats],
    ["stats OPTIONS", statsOptions],
    ["refresh POST", refresh],
    ["refresh OPTIONS", refreshOptions],
  ])("API v1 %s répond 404 sans base de données", async (_name, handler) => {
    const request = new Request("http://localhost/api/v1/games/x", { method: "POST", headers: { "x-api-key": "k" } });
    const res = await handler(request, { params: Promise.resolve({ slug: "x" }) });
    expect(res.status).toBe(404);
  });
});
