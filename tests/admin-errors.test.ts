import { describe, expect, it } from "vitest";
import { adminErrorKey } from "@/lib/admin-errors";

describe("adminErrorKey", () => {
  it("lit le format Better Auth ({ code, message })", () => {
    expect(adminErrorKey(403, { message: "LAST_ADMIN" })).toBe("lastAdmin");
    expect(adminErrorKey(403, { code: "SELF_ACTION", message: "SELF_ACTION" })).toBe("selfAction");
    expect(adminErrorKey(400, { code: "YOU_CANNOT_REMOVE_YOURSELF" })).toBe("selfAction");
  });

  it("lit le format de nos routes ({ error })", () => {
    expect(adminErrorKey(403, { error: "LAST_ADMIN" })).toBe("lastAdmin");
    expect(adminErrorKey(429, { error: "RATE_LIMITED" })).toBe("rateLimited");
  });

  it("se rabat sur le statut HTTP", () => {
    expect(adminErrorKey(401, null)).toBe("forbidden");
    expect(adminErrorKey(403, {})).toBe("forbidden");
    expect(adminErrorKey(404, { code: "USER_NOT_FOUND" })).toBe("notFound");
    expect(adminErrorKey(429, null)).toBe("rateLimited");
    expect(adminErrorKey(500, "x")).toBe("failed");
  });
});
