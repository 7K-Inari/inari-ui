import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { recordAdoptionLogin } from "@/api/activity";
import { mockServer } from "@/mocks/server";

beforeAll(() => mockServer.listen({ onUnhandledRequest: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

describe("recordAdoptionLogin", () => {
  it("posts exactly the fixed v1 UUID body to the selected organization", async () => {
    let body: unknown;
    let method: string | undefined;
    mockServer.use(http.post("*/api/v1/tenants/acme/adoption/activity-events/login", async ({ request }) => {
      method = request.method;
      body = await request.json();
      return HttpResponse.json({ replayed: true });
    }));
    await expect(recordAdoptionLogin("tok", "acme", "018f2b6e-42f4-8abc-9def-1234567890ab")).resolves.toBe(true);
    expect(method).toBe("POST");
    expect(body).toEqual({ version: "v1", eventId: "018f2b6e-42f4-8abc-9def-1234567890ab" });
    expect(Object.keys(body as Record<string, unknown>)).toHaveLength(2);
  });
});
