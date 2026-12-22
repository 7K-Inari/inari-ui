import { apiFetch } from "@/api/client";
import type { components } from "@/api/__generated__/schema";
import { resolveTenant } from "@/tenant/current";

// Extension per-user SSO sessions (W4): the console bootstraps a third-party
// (e.g. ArgoCD) session via a zero-prompt OIDC round-trip and hands the
// resulting material to the control plane, which stores it server-side. The
// material is never persisted client-side.
//
type ServerExtensionSession = components["schemas"]["SessionStruct"];
type ServerExtensionSessionInput = components["schemas"]["SessionInputBody"];
type ServerExtensionSessionOutputBody = components["schemas"]["SessionOutputBody"];

export interface ExtensionSessionViewModel {
  extensionId: string;
  state: string;
  expiresAt: string | null;
}

export type ExtensionSessionInput = Required<
  Pick<ServerExtensionSessionInput, "sessionMaterial" | "nonce">
>;

function toSessionViewModel(w: ServerExtensionSession): ExtensionSessionViewModel {
  return {
    extensionId: w.extensionId,
    state: w.state,
    expiresAt: w.expiresAt ?? null,
  };
}

// Hands freshly-bootstrapped third-party session material to the server. The
// material must be used for this call only — never stored or logged.
export async function postExtensionSession(
  token: string | undefined,
  tenant: string,
  extensionId: string,
  input: ExtensionSessionInput,
): Promise<ExtensionSessionViewModel> {
  const body: ServerExtensionSessionInput = {
    sessionMaterial: input.sessionMaterial,
    nonce: input.nonce,
  };
  const res = await apiFetch<ServerExtensionSessionOutputBody>(
    `/tenants/${encodeURIComponent(resolveTenant(tenant))}/extensions/${encodeURIComponent(extensionId)}/session`,
    { token, method: "POST", body },
  );
  return toSessionViewModel(res.session);
}
