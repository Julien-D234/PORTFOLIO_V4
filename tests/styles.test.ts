import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
const components = fs
  .readdirSync(path.join(root, "src"), { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".tsx"))
  .map((f) => path.join("src", f));

describe("styles compatibles avec la CSP", () => {
  it("aucun style= inline dans le JSX", () => {
    expect(components.length).toBeGreaterThan(0);
    expect(components.filter((f) => /\bstyle=/.test(read(f)))).toEqual([]);
  });

  it("aucune taille de texte invalide (text-13px au lieu de text-[13px])", () => {
    expect(components.filter((f) => /\btext-\d+px\b/.test(read(f)))).toEqual([]);
  });

  it("le loader Tailwind est branché dans next.config.ts", () => {
    expect(read("next.config.ts")).toContain("@tailwindcss/turbopack");
  });
});

describe("déconnexion", () => {
  it.each(["src/app/[lang]/admin/layout.tsx", "src/app/[lang]/profile/page.tsx"])("%s affiche la navigation", (f) => {
    expect(read(f)).toContain("<AppNav");
  });

  it("la navigation contient le bouton de déconnexion", () => {
    expect(read("src/components/app-nav.tsx")).toContain("<SignOutButton");
  });

  it("envoie un corps JSON (sinon Better Auth répond 415)", () => {
    const src = read("src/components/sign-out-button.tsx");
    expect(src).toContain('"content-type": "application/json"');
    expect(src).toContain("res.ok");
  });
});
