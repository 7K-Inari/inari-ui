import { apiFetch } from "@/api/client";
import type { components } from "@/api/__generated__/schema";
import { resolveTenant } from "@/tenant/current";

// M6.W6: IdP brokering + login-routing domains (Settings §3.3). The contract
// covers OIDC only; one provider per organization.

export type OidcProvider = components["schemas"]["BrokeredIdP"];
type CreateBrokeredIdPInputBody = components["schemas"]["CreateBrokeredIdPInputBody"];
type UpdateBrokeredIdPInputBody = components["schemas"]["UpdateBrokeredIdPInputBody"];
type ListBrokeredIdPsOutputBody = components["schemas"]["ListBrokeredIdPsOutputBody"];
type BrokeredIdPOutputBody = components["schemas"]["BrokeredIdPOutputBody"];

// Form values are a UI view model derived from the generated create contract:
// edit forms omit the write-only secret while create forms require it.
export type OidcProviderInput = Omit<CreateBrokeredIdPInputBody, "clientSecret"> & {
  clientSecret?: string;
};

function tenantPath(tenant: string): string {
  return `/tenants/${encodeURIComponent(resolveTenant(tenant))}/identity/providers`;
}

function providerPath(tenant: string, alias: string): string {
  return `${tenantPath(tenant)}/${encodeURIComponent(alias)}`;
}

export async function getIdentityProvider(
  token: string | undefined,
  tenant: string,
): Promise<OidcProvider | null> {
  const res = await apiFetch<ListBrokeredIdPsOutputBody>(tenantPath(tenant), { token });
  return res.providers?.[0] ?? null;
}

// Creates without currentAlias, otherwise patches the loaded provider. The
// server enforces one IdP per org and aliases remain stable during edits.
export async function putIdentityProvider(
  token: string | undefined,
  tenant: string,
  body: OidcProviderInput,
  currentAlias?: string,
): Promise<OidcProvider> {
  if (currentAlias !== undefined) {
    const updateBody: UpdateBrokeredIdPInputBody = {
      issuerUrl: body.issuerUrl,
      clientId: body.clientId,
      clientSecret: body.clientSecret,
      claimMapping: body.claimMapping,
      domainHints: body.domainHints ?? undefined,
    };
    const res = await apiFetch<BrokeredIdPOutputBody>(providerPath(tenant, currentAlias), {
      token,
      method: "PATCH",
      body: updateBody satisfies UpdateBrokeredIdPInputBody,
    });
    return res.provider;
  }
  if (!body.clientSecret) {
    throw new Error("clientSecret is required when creating an identity provider");
  }
  const createBody: CreateBrokeredIdPInputBody = {
    ...body,
    clientSecret: body.clientSecret,
  };
  const res = await apiFetch<BrokeredIdPOutputBody>(tenantPath(tenant), {
    token,
    method: "POST",
    body: createBody,
  });
  return res.provider;
}

// Rotates the write-only client secret. The new secret is never returned.
export async function rotateProviderSecret(
  token: string | undefined,
  tenant: string,
  alias: string,
  clientSecret: string,
): Promise<void> {
  const body: UpdateBrokeredIdPInputBody = { clientSecret };
  await apiFetch<BrokeredIdPOutputBody>(providerPath(tenant, alias), {
    token,
    method: "PATCH",
    body,
  });
}

export async function deleteIdentityProvider(
  token: string | undefined,
  tenant: string,
  alias: string,
): Promise<void> {
  await apiFetch<unknown>(providerPath(tenant, alias), {
    token,
    method: "DELETE",
  });
}

// Replaces the provider's domain hints. The server answers 409 when a domain
// is already claimed by another organization.
export async function putDomainHints(
  token: string | undefined,
  tenant: string,
  alias: string,
  domainHints: string[],
): Promise<OidcProvider> {
  const body: UpdateBrokeredIdPInputBody = { domainHints };
  const res = await apiFetch<BrokeredIdPOutputBody>(providerPath(tenant, alias), {
    token,
    method: "PATCH",
    body,
  });
  return res.provider;
}
