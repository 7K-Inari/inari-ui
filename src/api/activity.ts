import { apiFetch } from "@/api/client";
import type { components } from "@/api/__generated__/schema";
import { resolveTenant } from "@/tenant/current";

type LoginInputBody = components["schemas"]["LoginInputBody"];
type LoginOutputBody = components["schemas"]["LoginOutputBody"];

export async function recordAdoptionLogin(
  token: string | undefined,
  tenant: string,
  eventId: string,
): Promise<boolean> {
  const body: LoginInputBody = { version: "v1", eventId };
  const res = await apiFetch<LoginOutputBody>(
    `/tenants/${encodeURIComponent(resolveTenant(tenant))}/adoption/activity-events/login`,
    { token, method: "POST", body },
  );
  return res.replayed;
}
