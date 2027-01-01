import { apiFetch } from "@/api/client";
import type { components, operations } from "@/api/__generated__/schema";
import { resolveTenant } from "@/tenant/current";

export type RiceProposal = components["schemas"]["Proposal"];
export type RiceRevision = components["schemas"]["Revision"];
export type RiceReachSnapshot = components["schemas"]["ReachSnapshot"];
export type CreateRiceProposalInput = components["schemas"]["CreateProposalBody"];
export type PatchRiceProposalInput = components["schemas"]["PatchBody"];
export type RefreshRiceReachInput = components["schemas"]["ReachBody"];
export type UpdateRiceScoresInput = components["schemas"]["ScoresBody"];
export type RicePopulation = CreateRiceProposalInput["population"];
export type RiceWindow = CreateRiceProposalInput["window"];
export type OrganizationRiceListOptions = Pick<
  NonNullable<operations["listOrganizationRiceProposals"]["parameters"]["query"]>,
  "status" | "cursor" | "limit"
>;
export type PlatformRiceListOptions = Pick<
  NonNullable<operations["listPlatformRiceProposals"]["parameters"]["query"]>,
  "org" | "status" | "cursor" | "limit"
>;
export type RiceRevisionListOptions = Pick<
  NonNullable<operations["listOrganizationRiceRevisions"]["parameters"]["query"]>,
  "after" | "limit"
>;

type ProposalListOutput = components["schemas"]["ProposalListOutputBody"];
type RevisionListOutput = components["schemas"]["RevisionListOutputBody"];
type FinalizeBody = components["schemas"]["FinalizeBody"];

export interface RiceProposalPage {
  items: RiceProposal[];
  nextCursor: string | null;
}
export interface RiceRevisionPage {
  items: RiceRevision[];
  nextCursor: string | null;
}

type QueryValue = string | number | undefined;
type ProposalListQuery = OrganizationRiceListOptions & Partial<Pick<PlatformRiceListOptions, "org">>;

function query(values: Record<string, QueryValue>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const encoded = params.toString();
  return encoded ? `?${encoded}` : "";
}

function organizationCollection(tenant: string): string {
  return `/tenants/${encodeURIComponent(resolveTenant(tenant))}/rice-proposals`;
}

function itemPath(collection: string, id: string): string {
  return `${collection}/${encodeURIComponent(id)}`;
}

async function listProposals(
  token: string | undefined,
  collection: string,
  options: ProposalListQuery,
): Promise<RiceProposalPage> {
  const res = await apiFetch<ProposalListOutput>(`${collection}${query({
    org: options.org,
    status: options.status,
    cursor: options.cursor,
    limit: options.limit,
  })}`, { token });
  return { items: res.items ?? [], nextCursor: res.nextCursor ?? null };
}

async function createProposal(
  token: string | undefined,
  collection: string,
  input: CreateRiceProposalInput,
): Promise<RiceProposal> {
  return apiFetch<RiceProposal>(collection, { token, method: "POST", body: input });
}

async function mutateProposal<T>(
  token: string | undefined,
  path: string,
  method: "PATCH" | "POST" | "PUT",
  body: T,
): Promise<RiceProposal> {
  return apiFetch<RiceProposal>(path, { token, method, body });
}

async function listRevisions(
  token: string | undefined,
  path: string,
  options: RiceRevisionListOptions,
): Promise<RiceRevisionPage> {
  const res = await apiFetch<RevisionListOutput>(`${path}${query({
    after: options.after,
    limit: options.limit,
  })}`, { token });
  return { items: res.items ?? [], nextCursor: res.nextCursor ?? null };
}

export function listOrganizationRiceProposals(token: string | undefined, tenant: string, options: OrganizationRiceListOptions = {}): Promise<RiceProposalPage> {
  return listProposals(token, organizationCollection(tenant), options);
}

export function listPlatformRiceProposals(token: string | undefined, options: PlatformRiceListOptions = {}): Promise<RiceProposalPage> {
  return listProposals(token, "/platform/rice-proposals", options);
}

export function createOrganizationRiceProposal(token: string | undefined, tenant: string, input: CreateRiceProposalInput): Promise<RiceProposal> {
  return createProposal(token, organizationCollection(tenant), input);
}

export function createPlatformRiceProposal(token: string | undefined, input: CreateRiceProposalInput): Promise<RiceProposal> {
  return createProposal(token, "/platform/rice-proposals", input);
}

export function getOrganizationRiceProposal(token: string | undefined, tenant: string, id: string): Promise<RiceProposal> {
  return apiFetch<RiceProposal>(itemPath(organizationCollection(tenant), id), { token });
}

export function getPlatformRiceProposal(token: string | undefined, id: string): Promise<RiceProposal> {
  return apiFetch<RiceProposal>(itemPath("/platform/rice-proposals", id), { token });
}

export function patchOrganizationRiceProposal(token: string | undefined, tenant: string, id: string, input: PatchRiceProposalInput): Promise<RiceProposal> {
  return mutateProposal(token, itemPath(organizationCollection(tenant), id), "PATCH", input);
}

export function patchPlatformRiceProposal(token: string | undefined, id: string, input: PatchRiceProposalInput): Promise<RiceProposal> {
  return mutateProposal(token, itemPath("/platform/rice-proposals", id), "PATCH", input);
}

export function refreshOrganizationRiceReach(token: string | undefined, tenant: string, id: string, input: RefreshRiceReachInput): Promise<RiceProposal> {
  return mutateProposal(token, `${itemPath(organizationCollection(tenant), id)}/reach`, "PUT", input);
}

export function refreshPlatformRiceReach(token: string | undefined, id: string, input: RefreshRiceReachInput): Promise<RiceProposal> {
  return mutateProposal(token, `${itemPath("/platform/rice-proposals", id)}/reach`, "PUT", input);
}

export function updateOrganizationRiceScores(token: string | undefined, tenant: string, id: string, input: UpdateRiceScoresInput): Promise<RiceProposal> {
  return mutateProposal(token, `${itemPath(organizationCollection(tenant), id)}/scores`, "PUT", input);
}

export function updatePlatformRiceScores(token: string | undefined, id: string, input: UpdateRiceScoresInput): Promise<RiceProposal> {
  return mutateProposal(token, `${itemPath("/platform/rice-proposals", id)}/scores`, "PUT", input);
}

export function finalizeOrganizationRiceProposal(token: string | undefined, tenant: string, id: string, expectedRevision: number): Promise<RiceProposal> {
  const body: FinalizeBody = { expectedRevision };
  return mutateProposal(token, `${itemPath(organizationCollection(tenant), id)}/finalize`, "POST", body);
}

export function finalizePlatformRiceProposal(token: string | undefined, id: string, expectedRevision: number): Promise<RiceProposal> {
  const body: FinalizeBody = { expectedRevision };
  return mutateProposal(token, `${itemPath("/platform/rice-proposals", id)}/finalize`, "POST", body);
}

export function listOrganizationRiceRevisions(token: string | undefined, tenant: string, id: string, options: RiceRevisionListOptions = {}): Promise<RiceRevisionPage> {
  return listRevisions(token, `${itemPath(organizationCollection(tenant), id)}/revisions`, options);
}

export function listPlatformRiceRevisions(token: string | undefined, id: string, options: RiceRevisionListOptions = {}): Promise<RiceRevisionPage> {
  return listRevisions(token, `${itemPath("/platform/rice-proposals", id)}/revisions`, options);
}
