import { apiFetch } from "@/api/client";
import type { components, operations } from "@/api/__generated__/schema";
import { resolveTenant } from "@/tenant/current";

export type AdoptionView = components["schemas"]["AdoptionView"];
export type DORAView = components["schemas"]["DORAView"];
export type OrganizationAdoptionView = components["schemas"]["OrganizationAdoptionView"];
export type AdoptionWindow = NonNullable<
  NonNullable<operations["getOrganizationAdoption"]["parameters"]["query"]>["window"]
>;
export type PlatformOrganizationOptions = Pick<
  NonNullable<operations["listPlatformAdoptionOrganizations"]["parameters"]["query"]>,
  "cursor" | "limit"
>;

export interface PlatformOrganizationPage {
  items: OrganizationAdoptionView[];
  nextCursor: string | null;
}

type PlatformOrganizationOutput = components["schemas"]["PlatformOrganizationsOutputBody"];

function query(values: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const encoded = params.toString();
  return encoded ? `?${encoded}` : "";
}

export function getOrganizationAdoption(
  token: string | undefined,
  tenant: string,
  window: AdoptionWindow,
): Promise<AdoptionView> {
  return apiFetch<AdoptionView>(
    `/tenants/${encodeURIComponent(resolveTenant(tenant))}/adoption${query({ window })}`,
    { token },
  );
}

export function getPlatformAdoption(
  token: string | undefined,
  window: AdoptionWindow,
): Promise<AdoptionView> {
  return apiFetch<AdoptionView>(`/platform/adoption${query({ window })}`, { token });
}

export async function listPlatformAdoptionOrganizations(
  token: string | undefined,
  window: AdoptionWindow,
  options: PlatformOrganizationOptions = {},
): Promise<PlatformOrganizationPage> {
  const res = await apiFetch<PlatformOrganizationOutput>(
    `/platform/adoption/organizations${query({ window, cursor: options.cursor, limit: options.limit })}`,
    { token },
  );
  return { items: res.items ?? [], nextCursor: res.nextCursor ?? null };
}

export function getOrganizationDORA(
  token: string | undefined,
  tenant: string,
  month: string,
): Promise<DORAView> {
  return apiFetch<DORAView>(
    `/tenants/${encodeURIComponent(resolveTenant(tenant))}/adoption/dora${query({ month })}`,
    { token },
  );
}

export function getPlatformDORA(
  token: string | undefined,
  month: string,
): Promise<DORAView> {
  return apiFetch<DORAView>(`/platform/adoption/dora${query({ month })}`, { token });
}
