import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { exportAuditEvents, listAuditEvents, listAuditEventsPage } from "@/api/audit";
import { mockServer } from "@/mocks/server";

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

describe("audit api", () => {
  it("maps canonical AuditEvent values and forwards every filter", async () => {
    let search = new URLSearchParams();
    mockServer.use(
      http.get("*/api/v1/tenants/:org/audit-events", ({ request }) => {
        search = new URL(request.url).searchParams;
        return HttpResponse.json({
          events: [
            {
              id: "ev-1",
              orgId: "org:acme",
              actor: "jane@acme.example",
              action: "deploy.create",
              objectType: "instance",
              objectId: "ri-1",
              payload: { message: "created" },
              createdAt: "2026-06-01T00:00:00Z",
            },
          ],
          nextCursor: "cursor-1",
        });
      }),
    );
    const filters = {
      actor: "jane@acme.example",
      action: "deploy.create",
      objectType: "instance",
      from: "2026-06-01T00:00",
      to: "2026-06-02T00:00",
    };
    await expect(listAuditEvents("tok", "acme", filters)).resolves.toEqual([
      {
        id: "ev-1",
        tenant: "acme",
        actor: "jane@acme.example",
        action: "deploy.create",
        objectType: "instance",
        objectName: "ri-1",
        detail: '{"message":"created"}',
        at: "2026-06-01T00:00:00Z",
      },
    ]);
    for (const [name, value] of Object.entries(filters)) {
      expect(search.get(name)).toBe(value);
    }
  });

  it("forwards keyset options and returns the canonical next cursor", async () => {
    let search = new URLSearchParams();
    mockServer.use(
      http.get("*/api/v1/tenants/:org/audit-events", ({ request }) => {
        search = new URL(request.url).searchParams;
        return HttpResponse.json({ events: [], nextCursor: "next-cursor" });
      }),
    );

    await expect(
      listAuditEventsPage("tok", "acme", { limit: 25, cursor: "current-cursor" }),
    ).resolves.toEqual({ events: [], nextCursor: "next-cursor" });
    expect(search.get("limit")).toBe("25");
    expect(search.get("cursor")).toBe("current-cursor");
  });

  it("returns an empty view-model list for a null canonical events field", async () => {
    mockServer.use(
      http.get("*/api/v1/tenants/:org/audit-events", () =>
        HttpResponse.json({ events: null }),
      ),
    );
    await expect(listAuditEvents("tok", "acme")).resolves.toEqual([]);
  });

  it("uses the canonical CSV export path", async () => {
    let search = new URLSearchParams();
    mockServer.use(
      http.get("*/api/v1/tenants/:org/audit-events/export", ({ request }) => {
        search = new URL(request.url).searchParams;
        return new HttpResponse("id,tenant,actor,action,objectType,objectName,detail,at\n", {
          headers: { "Content-Type": "text/csv; charset=utf-8" },
        });
      }),
    );
    await expect(
      exportAuditEvents("tok", "acme", { action: "deploy.create" }),
    ).resolves.toContain("id,tenant,actor");
    expect(search.get("action")).toBe("deploy.create");
  });
});
