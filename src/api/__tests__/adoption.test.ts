import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  getOrganizationAdoption,
  getOrganizationDORA,
  getPlatformAdoption,
  getPlatformDORA,
  listPlatformAdoptionOrganizations,
} from "@/api/adoption";
import { mockServer } from "@/mocks/server";

beforeAll(() => mockServer.listen({ onUnhandledRequest: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

describe("adoption API", () => {
  it("calls the organization rolling endpoint with the exact tenant and window", async () => {
    let seen: URL | undefined;
    mockServer.use(http.get("*/api/v1/tenants/acme%20west/adoption", ({ request }) => {
      seen = new URL(request.url);
      return HttpResponse.json({ marker: "organization" });
    }));
    await expect(getOrganizationAdoption("tok", "acme west", "30d")).resolves.toEqual({ marker: "organization" });
    expect(seen?.searchParams.get("window")).toBe("30d");
  });

  it("calls independent platform adoption and DORA endpoints", async () => {
    const paths: string[] = [];
    mockServer.use(
      http.get("*/api/v1/platform/adoption", ({ request }) => {
        paths.push(new URL(request.url).pathname + new URL(request.url).search);
        return HttpResponse.json({ marker: "instance" });
      }),
      http.get("*/api/v1/platform/adoption/dora", ({ request }) => {
        paths.push(new URL(request.url).pathname + new URL(request.url).search);
        return HttpResponse.json({ marker: "platform-dora" });
      }),
    );
    await expect(getPlatformAdoption("tok", "7d")).resolves.toEqual({ marker: "instance" });
    await expect(getPlatformDORA("tok", "2026-12")).resolves.toEqual({ marker: "platform-dora" });
    expect(paths).toEqual([
      "/api/v1/platform/adoption?window=7d",
      "/api/v1/platform/adoption/dora?month=2026-12",
    ]);
  });

  it("passes bounded organization cursors and normalizes an empty null page", async () => {
    let seen: URL | undefined;
    mockServer.use(http.get("*/api/v1/platform/adoption/organizations", ({ request }) => {
      seen = new URL(request.url);
      return HttpResponse.json({ items: null });
    }));
    await expect(listPlatformAdoptionOrganizations("tok", "24h", {
      cursor: "opaque+/=",
      limit: 25,
    })).resolves.toEqual({ items: [], nextCursor: null });
    expect(seen?.searchParams.get("window")).toBe("24h");
    expect(seen?.searchParams.get("cursor")).toBe("opaque+/=");
    expect(seen?.searchParams.get("limit")).toBe("25");
  });

  it("calls organization DORA with a required UTC month", async () => {
    let seen: URL | undefined;
    mockServer.use(http.get("*/api/v1/tenants/acme/adoption/dora", ({ request }) => {
      seen = new URL(request.url);
      return HttpResponse.json({ status: "unknown", reason: "no_reviewed_result" });
    }));
    await expect(getOrganizationDORA("tok", "acme", "2027-01")).resolves.toMatchObject({
      status: "unknown",
      reason: "no_reviewed_result",
    });
    expect(seen?.searchParams.get("month")).toBe("2027-01");
  });
});
