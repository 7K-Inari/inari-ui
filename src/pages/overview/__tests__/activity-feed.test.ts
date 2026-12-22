import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  fetchRecentActivity,
  mergeOrgActivity,
  sortActivity,
  type ActivityItem,
} from "@/pages/overview/activity-feed";
import { mockServer } from "@/mocks/server";

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

describe("activity feed", () => {
  it("fetches bounded canonical audit events and maps the activity view model", async () => {
    let limit: string | null = null;
    mockServer.use(
      http.get("*/api/v1/tenants/:org/audit-events", ({ request }) => {
        limit = new URL(request.url).searchParams.get("limit");
        return HttpResponse.json({
          events: [
            {
              id: "ev-2",
              orgId: "org:acme",
              actor: "jane@acme.example",
              action: "cluster.updated",
              objectType: "cluster",
              objectId: "kind-dev",
              payload: {},
              createdAt: "2026-06-02T00:00:00Z",
            },
            {
              id: "ev-1",
              orgId: "org:acme",
              actor: "jane@acme.example",
              action: "cluster.created",
              objectType: "cluster",
              objectId: "kind-dev",
              payload: {},
              createdAt: "2026-06-01T00:00:00Z",
            },
          ],
          nextCursor: null,
        });
      }),
    );

    await expect(fetchRecentActivity("tok", "acme", 2)).resolves.toEqual([
      {
        id: "ev-2",
        org: "acme",
        title: "cluster.updated",
        detail: "cluster/kind-dev · jane@acme.example",
        at: "2026-06-02T00:00:00Z",
      },
      {
        id: "ev-1",
        org: "acme",
        title: "cluster.created",
        detail: "cluster/kind-dev · jane@acme.example",
        at: "2026-06-01T00:00:00Z",
      },
    ]);
    expect(limit).toBe("2");
  });

  it("sorts equal-time activity by ascending ID and retains bounded merge limits", () => {
    const item = (id: string, org: string): ActivityItem => ({
      id,
      org,
      title: id,
      detail: "detail",
      at: "2026-06-01T00:00:00Z",
    });
    const acme = [item("a3", "acme"), item("a1", "acme"), item("a2", "acme")];
    const globex = [item("g2", "globex"), item("g1", "globex")];

    expect(sortActivity(acme).map((entry) => entry.id)).toEqual(["a1", "a2", "a3"]);
    expect(mergeOrgActivity([acme, globex], 2, 3).map((entry) => entry.id)).toEqual([
      "a1",
      "a2",
      "g1",
    ]);
  });
});
