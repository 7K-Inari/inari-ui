import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  deleteIdentityProvider,
  getIdentityProvider,
  putDomainHints,
  putIdentityProvider,
  rotateProviderSecret,
} from "@/api/idp";
import { policyMockControl, putIdpProviderMock } from "@/mocks/fixtures/m6";
import { mockServer } from "@/mocks/server";

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  policyMockControl.reset();
});
afterAll(() => mockServer.close());

const input = {
  alias: "acme-sso",
  issuerUrl: "https://idp.acme.example",
  clientId: "inari-acme",
  clientSecret: "sec-initial",
  claimMapping: { email: "email", groups: "groups" },
  domainHints: ["acme.example"],
};

describe("idp api", () => {
  it("returns null when the canonical provider list is empty", async () => {
    await expect(getIdentityProvider("tok", "acme")).resolves.toBeNull();
  });

  it("creates a provider via the canonical POST contract", async () => {
    let seenBody: unknown = null;
    mockServer.use(
      http.post("*/api/v1/tenants/:org/identity/providers", async ({ request }) => {
        seenBody = await request.json();
        return HttpResponse.json({
          provider: {
            alias: "acme-sso",
            claimMapping: { email: "email", groups: "groups" },
            clientId: "inari-acme",
            createdAt: new Date().toISOString(),
            domainHints: ["acme.example"],
            issuerUrl: "https://idp.acme.example",
          },
        });
      }),
    );
    const provider = await putIdentityProvider("tok", "acme", input);
    expect(seenBody).toEqual(input);
    expect(provider.alias).toBe("acme-sso");
  });

  it("patches the current provider alias without sending an alias rename", async () => {
    let seenBody: unknown = null;
    mockServer.use(
      http.patch("*/api/v1/tenants/:org/identity/providers/:alias", async ({ request, params }) => {
        expect(params.alias).toBe("acme-sso");
        seenBody = await request.json();
        return HttpResponse.json({
          provider: {
            alias: "acme-sso",
            claimMapping: input.claimMapping,
            clientId: "inari-acme-next",
            createdAt: new Date().toISOString(),
            domainHints: input.domainHints,
            issuerUrl: input.issuerUrl,
          },
        });
      }),
    );
    const provider = await putIdentityProvider("tok", "acme", input, "acme-sso");
    expect(seenBody).not.toHaveProperty("alias");
    expect(seenBody).toMatchObject({ clientId: "inari-acme", issuerUrl: input.issuerUrl });
    expect(provider.clientId).toBe("inari-acme-next");
  });

  it("replaces domain hints through the canonical PATCH contract", async () => {
    putIdpProviderMock("acme", input);
    const provider = await putDomainHints("tok", "acme", "acme-sso", [
      "acme.example",
      "*.acme.example",
    ]);
    expect(provider.domainHints).toEqual(["acme.example", "*.acme.example"]);
  });

  it("rotates the write-only secret through the canonical PATCH contract", async () => {
    putIdpProviderMock("acme", input);
    await expect(
      rotateProviderSecret("tok", "acme", "acme-sso", "sec-rotated"),
    ).resolves.toBeUndefined();
    expect(JSON.stringify(policyMockControl.getState().idpProviders)).not.toContain("sec-rotated");
  });

  it("deletes the provider by alias", async () => {
    putIdpProviderMock("acme", input);
    await deleteIdentityProvider("tok", "acme", "acme-sso");
    await expect(getIdentityProvider("tok", "acme")).resolves.toBeNull();
  });
});
