export type AdminErrorKey = "selfAction" | "lastAdmin" | "forbidden" | "notFound" | "rateLimited" | "failed";

/**
 * Nos routes répondent `{ error: "CODE" }`, Better Auth `{ code, message }` :
 * on accepte les deux formats, puis on se rabat sur le statut HTTP.
 */
export function adminErrorKey(status: number, body: unknown): AdminErrorKey {
  const b = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const codes = [b.error, b.code, b.message];
  if (codes.some((c) => c === "SELF_ACTION" || c === "YOU_CANNOT_BAN_YOURSELF" || c === "YOU_CANNOT_REMOVE_YOURSELF")) {
    return "selfAction";
  }
  if (codes.includes("LAST_ADMIN")) return "lastAdmin";
  if (status === 401 || status === 403) return "forbidden";
  if (status === 404) return "notFound";
  if (status === 429) return "rateLimited";
  return "failed";
}
