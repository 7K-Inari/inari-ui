import { apiFetch } from "@/api/client";
import type { components } from "@/api/__generated__/schema";
import { resolveTenant } from "@/tenant/current";

// Identity settings REST surface (inari-server, huma). Shapes match the
// implemented server contract (inari-server internal/types IdentityClient,
// internal/tenancy/identity_http.go) — verified live 2026-09-28.

export type OidcClientType = "service" | "public";

export interface OidcClient {
  clientId: string;
  name: string;
  type: OidcClientType;
  audiences: string[];
  scopes: string[];
  redirectUris?: string[];
  status: "active" | "disabled";
  createdAt: string;
}

export interface OidcScope {
  audience: string;
  scopes: string[];
}

type CreateIdentityClientInputBody = components["schemas"]["CreateIdentityClientInputBody"];
type UpdateIdentityClientInputBody = components["schemas"]["UpdateIdentityClientInputBody"];
type PutClientScopesInputBody = components["schemas"]["PutClientScopesInputBody"];
type ServerIdentityClient = components["schemas"]["IdentityClient"];
type ListIdentityClientsOutputBody = components["schemas"]["ListIdentityClientsOutputBody"];
type CreateIdentityClientOutputBody = components["schemas"]["CreateIdentityClientOutputBody"];
type IdentityClientOutputBody = components["schemas"]["IdentityClientOutputBody"];
type RotateSecretOutputBody = components["schemas"]["RotateSecretOutputBody"];
type ListIdentityScopesOutputBody = components["schemas"]["ListIdentityScopesOutputBody"];

export type OidcClientInput = Pick<CreateIdentityClientInputBody, "name" | "type"> & {
  audiences: NonNullable<CreateIdentityClientInputBody["audiences"]>;
  scopes: NonNullable<CreateIdentityClientInputBody["scopes"]>;
  redirectUris: NonNullable<CreateIdentityClientInputBody["redirectUris"]>;
};

// One-time secret: returned only on create/rotate, never retrievable again.
export interface ClientSecret {
  clientId: string;
  secret: string;
}

function toOidcClient(client: ServerIdentityClient): OidcClient {
  return {
    clientId: client.clientId,
    name: client.name,
    type: client.type === "public" ? "public" : "service",
    audiences: client.audiences ?? [],
    scopes: client.scopes ?? [],
    redirectUris: client.redirectUris ?? [],
    status: client.status === "active" ? "active" : "disabled",
    createdAt: client.createdAt,
  };
}

function tenantPath(tenant: string): string {
  return `/tenants/${encodeURIComponent(resolveTenant(tenant))}`;
}

export async function listOidcClients(
  token: string | undefined,
  tenant: string,
): Promise<OidcClient[]> {
  const res = await apiFetch<ListIdentityClientsOutputBody>(
    `${tenantPath(tenant)}/identity/clients`,
    { token },
  );
  return (res.clients ?? []).map(toOidcClient);
}

export async function createOidcClient(
  token: string | undefined,
  tenant: string,
  body: OidcClientInput,
): Promise<{ client: OidcClient; secret: ClientSecret | null }> {
  const res = await apiFetch<CreateIdentityClientOutputBody>(
    `${tenantPath(tenant)}/identity/clients`,
    { token, method: "POST", body: body satisfies CreateIdentityClientInputBody },
  );
  return {
    client: toOidcClient(res.client),
    secret: res.secret ? { clientId: res.client.clientId, secret: res.secret } : null,
  };
}

export async function updateOidcClient(
  token: string | undefined,
  tenant: string,
  clientId: string,
  body: OidcClientInput,
): Promise<OidcClient> {
  const updateBody: UpdateIdentityClientInputBody = {
    name: body.name,
    audiences: body.audiences,
    scopes: body.scopes,
    redirectUris: body.redirectUris,
  };
  const res = await apiFetch<IdentityClientOutputBody>(
    `${tenantPath(tenant)}/identity/clients/${encodeURIComponent(clientId)}`,
    { token, method: "PATCH", body: updateBody },
  );
  return toOidcClient(res.client);
}

export async function deleteOidcClient(
  token: string | undefined,
  tenant: string,
  clientId: string,
): Promise<void> {
  await apiFetch<unknown>(
    `${tenantPath(tenant)}/identity/clients/${encodeURIComponent(clientId)}`,
    { token, method: "DELETE" },
  );
}

export async function rotateClientSecret(
  token: string | undefined,
  tenant: string,
  clientId: string,
): Promise<ClientSecret> {
  const res = await apiFetch<RotateSecretOutputBody>(
    `${tenantPath(tenant)}/identity/clients/${encodeURIComponent(clientId)}/secret:rotate`,
    { token, method: "POST" },
  );
  return { clientId, secret: res.secret };
}

export async function listOidcScopes(
  token: string | undefined,
  tenant: string,
): Promise<OidcScope[]> {
  const res = await apiFetch<ListIdentityScopesOutputBody>(
    `${tenantPath(tenant)}/identity/scopes`,
    { token },
  );
  return (res.scopes ?? []).map((scope) => ({
    audience: scope.audience,
    scopes: scope.scopes ?? [],
  }));
}

export async function putClientScopes(
  token: string | undefined,
  tenant: string,
  clientId: string,
  scopes: string[],
): Promise<OidcClient> {
  const body: PutClientScopesInputBody = { scopes };
  const res = await apiFetch<IdentityClientOutputBody>(
    `${tenantPath(tenant)}/identity/clients/${encodeURIComponent(clientId)}/scopes`,
    { token, method: "PUT", body },
  );
  return toOidcClient(res.client);
}

export interface CanonicalItemID {
  source: string;
  name: string;
}

// External trusted-source identity is exactly <source>/<package>. Internal
// component:/discovered: IDs remain single-path-segment identifiers.
export function parseCanonicalItemID(id: string): CanonicalItemID | null {
  const parts = id.split("/");
  if (parts.length !== 2 || !parts[0] || !parts[1] || id.includes(":")) return null;
  return { source: parts[0], name: parts[1] };
}

export function canonicalItemPath(id: string): string {
  const canonical = parseCanonicalItemID(id);
  if (!canonical) return `/catalog/${encodeURIComponent(id)}`;
  return `/catalog/${encodeURIComponent(canonical.source)}/${encodeURIComponent(canonical.name)}`;
}

export function canonicalTemplatePath(id: string): string {
  const canonical = parseCanonicalItemID(id);
  if (!canonical) return `/templates/${encodeURIComponent(id)}`;
  return `/templates/${encodeURIComponent(canonical.source)}/${encodeURIComponent(canonical.name)}`;
}

export function canonicalAddonAdoptPath(clusterId: string, id: string): string {
  const canonical = parseCanonicalItemID(id);
  const base = `/clusters/${encodeURIComponent(clusterId)}/addons`;
  if (!canonical) return `${base}/${encodeURIComponent(id)}/adopt`;
  return `${base}/${encodeURIComponent(canonical.source)}/${encodeURIComponent(canonical.name)}/adopt`;
}

export function itemRouteID(params: {
  itemId?: string;
  source?: string;
  name?: string;
}): string {
  if (params.itemId) return params.itemId;
  if (params.source && params.name) return `${params.source}/${params.name}`;
  return "";
}
