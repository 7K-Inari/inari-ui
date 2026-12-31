import { apiFetch } from "@/api/client";
import type { components, operations } from "@/api/__generated__/schema";
import { resolveTenant } from "@/tenant/current";

// Org-scoped GitOps repo registry (Feature A, M1W1): the console lists,
// registers, edits, and unregisters team/platform GitOps state repos.
//
export type GitRepoProvider = "github";
export type GitRepoScope = "platform" | "team";
export type GitRepoCommitPolicy = "direct" | "pull_request";

type ServerTenantGitRepo = components["schemas"]["TenantGitRepo"];
type ServerGitProviderStatus = components["schemas"]["GitProviderStatus"];
type ListGitReposOutputBody = components["schemas"]["SemanticGitRepoListOutputBody"];
type GitRepoOutputBody = components["schemas"]["RepoOutputBody"];
type UnregisterOutputBody = components["schemas"]["UnregisterOutputBody"];

function repoScope(value: string): GitRepoScope {
  return value === "team" ? "team" : "platform";
}

function repoCommitPolicy(value: string): GitRepoCommitPolicy {
  return value === "pull_request" ? "pull_request" : "direct";
}

function providerState(value: string): GitProviderStatusViewModel["state"] {
  return value === "ok" || value === "not_installed" || value === "invalid_credentials" || value === "rate_limited"
    ? value
    : "unknown";
}

export interface GitRepoViewModel {
  id: string;
  orgId: string;
  name: string;
  repo: string;
  provider: GitRepoProvider;
  scope: GitRepoScope;
  teamId: string | null;
  commitPolicy: GitRepoCommitPolicy;
  baseBranch: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GitProviderStatusViewModel {
  state: "ok" | "not_installed" | "invalid_credentials" | "rate_limited" | "unknown";
  authModel: string;
  installationId: number | null;
  apiBase: string | null;
  checkedAt: string;
}

export type RegisterGitRepoInput = components["schemas"]["RegisterInputBody"];
export type UpdateGitRepoInput = components["schemas"]["UpdateInputBody"];
export type UnregisterGitRepoOptions = NonNullable<
  operations["unregisterGitRepo"]["parameters"]["query"]
>;

function toViewModel(w: ServerTenantGitRepo): GitRepoViewModel {
  return {
    id: w.id,
    orgId: w.orgId,
    name: w.name,
    repo: w.repo,
    provider: "github",
    scope: repoScope(w.scope),
    teamId: w.teamId ?? null,
    commitPolicy: repoCommitPolicy(w.commitPolicy),
    baseBranch: w.baseBranch,
    isDefault: w.isDefault,
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
  };
}

function toStatusViewModel(w: ServerGitProviderStatus): GitProviderStatusViewModel {
  return {
    state: providerState(w.state),
    authModel: w.authModel,
    installationId: w.installationId ?? null,
    apiBase: w.apiBase ?? null,
    checkedAt: w.checkedAt,
  };
}

function basePath(tenant: string): string {
  return `/tenants/${encodeURIComponent(resolveTenant(tenant))}/git-repos`;
}

export async function listGitRepos(
  token: string | undefined,
  tenant: string,
): Promise<GitRepoViewModel[]> {
  const res = await apiFetch<ListGitReposOutputBody>(basePath(tenant), {
    token,
  });
  return (res.repos ?? []).map(toViewModel);
}

export async function registerGitRepo(
  token: string | undefined,
  tenant: string,
  body: RegisterGitRepoInput,
): Promise<GitRepoViewModel> {
  const res = await apiFetch<GitRepoOutputBody>(basePath(tenant), {
    token,
    method: "POST",
    body,
  });
  return toViewModel(res.repo);
}

export interface GitRepoDetail extends GitRepoViewModel {
  status: GitProviderStatusViewModel | null;
}

export async function getGitRepo(
  token: string | undefined,
  tenant: string,
  id: string,
): Promise<GitRepoDetail> {
  const res = await apiFetch<GitRepoOutputBody>(
    `${basePath(tenant)}/${encodeURIComponent(id)}`,
    { token },
  );
  return {
    ...toViewModel(res.repo),
    status: res.gitProviderStatus ? toStatusViewModel(res.gitProviderStatus) : null,
  };
}

export async function updateGitRepo(
  token: string | undefined,
  tenant: string,
  id: string,
  body: UpdateGitRepoInput,
): Promise<GitRepoViewModel> {
  const res = await apiFetch<GitRepoOutputBody>(
    `${basePath(tenant)}/${encodeURIComponent(id)}`,
    { token, method: "PATCH", body },
  );
  return toViewModel(res.repo);
}

export async function unregisterGitRepo(
  token: string | undefined,
  tenant: string,
  id: string,
  opts?: UnregisterGitRepoOptions,
): Promise<void> {
  const params = new URLSearchParams();
  if (opts?.force) params.set("force", "true");
  if (opts?.mode) params.set("mode", opts.mode);
  const qs = params.toString();
  await apiFetch<UnregisterOutputBody>(
    `${basePath(tenant)}/${encodeURIComponent(id)}${qs ? `?${qs}` : ""}`,
    { token, method: "DELETE" },
  );
}
