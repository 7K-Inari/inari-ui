import { describe, expect, it, vi } from "vitest";

import { deriveLoginEventId, recordAuthenticationLogins } from "@/auth/login-events";

const authentication = {
  sid: "keycloak-session",
  auth_time: 1_767_801_600,
  organization: {
    acme: { name: "Acme" },
    globex: { name: "Globex" },
  },
};

describe("login-event-v1 authentication identity", () => {
  it("derives the same RFC UUIDv8 for reloads and retries of one org/session", async () => {
    const first = await deriveLoginEventId(authentication, "acme");
    const retry = await deriveLoginEventId({ ...authentication }, "acme");
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(retry).toBe(first);
  });

  it("changes the event identity by organization and actual auth session/time", async () => {
    const base = await deriveLoginEventId(authentication, "acme");
    expect(await deriveLoginEventId(authentication, "globex")).not.toBe(base);
    expect(await deriveLoginEventId({ ...authentication, sid: "new-session" }, "acme")).not.toBe(base);
    expect(await deriveLoginEventId({ ...authentication, auth_time: 1_767_801_601 }, "acme")).not.toBe(base);
  });

  it("skips missing or invalid authentication identity without emitting", async () => {
    expect(await deriveLoginEventId({ organization: { acme: {} } }, "acme")).toBeNull();
    expect(await deriveLoginEventId({ ...authentication, auth_time: "now" }, "acme")).toBeNull();
    const record = vi.fn();
    await recordAuthenticationLogins("token", { organization: { acme: {} } }, record);
    expect(record).not.toHaveBeenCalled();
  });

  it("records once per represented org with stable IDs and no extra event fields", async () => {
    const record = vi.fn().mockResolvedValue(false);
    await recordAuthenticationLogins("token", authentication, record);
    expect(record).toHaveBeenCalledTimes(2);
    const acmeId = await deriveLoginEventId(authentication, "acme");
    const globexId = await deriveLoginEventId(authentication, "globex");
    expect(record).toHaveBeenCalledWith("token", "acme", acmeId);
    expect(record).toHaveBeenCalledWith("token", "globex", globexId);

    record.mockResolvedValueOnce(true);
    await recordAuthenticationLogins("token", authentication, record);
    expect(record.mock.calls.slice(2).map((call) => call[2])).toEqual([acmeId, globexId]);
  });

  it("isolates recording failures and does not retry with new identities", async () => {
    const record = vi.fn()
      .mockRejectedValueOnce(new Error("unavailable"))
      .mockResolvedValueOnce(false);
    await expect(recordAuthenticationLogins("token", authentication, record)).resolves.toBeUndefined();
    expect(record).toHaveBeenCalledTimes(2);
  });
});
