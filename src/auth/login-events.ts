import { recordAdoptionLogin } from "@/api/activity";
import { parseOrganizations } from "@/auth/orgs";

const LOGIN_EVENT_NAMESPACE = "inari:login-event-v1";

// UUIDv8 carries a SHA-256-derived authentication/session identity. The raw
// Keycloak session ID and auth_time never leave this module or enter logs.
export async function deriveLoginEventId(
  parsedToken: Record<string, unknown> | undefined,
  organization: string,
): Promise<string | null> {
  const sid = parsedToken?.["sid"];
  const authTime = parsedToken?.["auth_time"];
  if (
    typeof sid !== "string" || sid.trim() === "" ||
    typeof authTime !== "number" || !Number.isInteger(authTime) || authTime <= 0 ||
    organization.trim() === "" || !globalThis.crypto?.subtle
  ) {
    return null;
  }
  const source = `${LOGIN_EVENT_NAMESPACE}\0${sid}\0${authTime}\0${organization}`;
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));
  const bytes = new Uint8Array(digest).slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export async function recordAuthenticationLogins(
  token: string | undefined,
  parsedToken: Record<string, unknown> | undefined,
  record: typeof recordAdoptionLogin = recordAdoptionLogin,
): Promise<void> {
  const organizations = parseOrganizations(parsedToken).map((organization) => organization.id);
  // A failed analytics write never blocks authentication or another org. A
  // later invocation derives the same UUID and is therefore a safe retry.
  await Promise.allSettled(organizations.map(async (organization) => {
    const eventId = await deriveLoginEventId(parsedToken, organization);
    if (eventId !== null) await record(token, organization, eventId);
  }));
}
