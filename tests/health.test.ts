import { afterEach, describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";
import { setDbOverride } from "@/server/db";
import { createTestEnv } from "./helpers/auth-env";

describe("/api/health", () => {
  afterEach(() => setDbOverride(undefined));

  it("200 si la base répond, 503 sans détail si elle est coupée", async () => {
    const env = await createTestEnv();
    setDbOverride(env.db);
    const up = await GET();
    expect(up.status).toBe(200);
    expect(await up.json()).toEqual({ status: "ok" });

    await env.client.close();
    const down = await GET();
    expect(down.status).toBe(503);
    expect(await down.json()).toEqual({ status: "unavailable" });
  });
});
