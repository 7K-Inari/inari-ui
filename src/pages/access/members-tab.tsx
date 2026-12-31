import * as React from "react";

import { ApiError } from "@/api/client";
import { useAsyncResource } from "@/api/hooks";
import {
  addTeamMember,
  createTeam,
  deleteOrgMember,
  deleteTeam,
  listOrgMembers,
  listTeamMembers,
  listTeams,
  putOrgMember,
  removeTeamMember,
} from "@/api/tenants";
import type { OrgMemberView, Team } from "@/api/tenants";
import { useAuth } from "@/auth/auth-context";
import { Badge, Button, Card, Input } from "7k-design-system/react";
import { CapabilityGate, useOrgCapabilities } from "@/pages/settings/components/capability-gate";
import { useTenant } from "@/tenant/tenant-context";
import { LoadingState } from "@/components/loading";
import { ActionErrorNotice } from "@/components/limit-exceeded";

function InviteForm({ disabled, onDone }: { disabled: boolean; onDone: () => void }) {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const { data: teams } = useAsyncResource((t) => listTeams(t, tenant), [tenant]);
  const [email, setEmail] = React.useState("");
  const [team, setTeam] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [actionError, setActionError] = React.useState<unknown>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setActionError(null);
    setSaving(true);
    try {
      await putOrgMember(token, tenant, email, { teams: team ? [team] : undefined });
      setEmail("");
      setTeam("");
      onDone();
    } catch (error) {
      setActionError(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <div className="card-header"><h2 className="mono-label">Invite member</h2></div>
      <div className="card-body">
        <form className="max-w-xl space-y-3" onSubmit={submit}>
          <div className="space-y-1.5">
            <label className="form-label" htmlFor="invite-email">Email</label>
            <Input id="invite-email" type="email" value={email} onChange={setEmail} disabled={disabled} required />
          </div>
          <div className="space-y-1.5">
            <label className="form-label" htmlFor="invite-team">Team (optional)</label>
            <select id="invite-team" className="select-native" value={team} onChange={(event) => setTeam(event.target.value)} disabled={disabled}>
              <option value="">No team</option>
              {(teams ?? []).map((candidate) => <option key={candidate.id} value={candidate.name}>{candidate.displayName || candidate.name}</option>)}
            </select>
          </div>
          {actionError != null && <ActionErrorNotice error={actionError} fallback="Failed to invite member" />}
          <CapabilityGate capability="manageMembers" mode="disable">
            <Button type="submit" disabled={saving || disabled}>{saving ? "Inviting…" : "Invite"}</Button>
          </CapabilityGate>
        </form>
      </div>
    </Card>
  );
}

function MemberRow({ member, canManage, onChanged }: { member: OrgMemberView; canManage: boolean; onChanged: () => void }) {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const [busy, setBusy] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const remove = async () => {
    setActionError(null);
    setBusy(true);
    try {
      await deleteOrgMember(token, tenant, member.userId);
      onChanged();
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : "Failed to remove member");
    } finally {
      setBusy(false);
    }
  };

  return (
    <tr className="border-t hover:u-raised/30">
      <td className="px-4 py-2 font-medium">{member.displayName}</td>
      <td className="px-4 py-2 u-muted">{member.email}</td>
      <td className="px-4 py-2">
        <div className="flex flex-wrap gap-1">
          {(member.teams ?? []).map((team) => <Badge key={team} variant="neutral">{team}</Badge>)}
          {(member.teams ?? []).length === 0 && <span className="u-muted">No teams</span>}
        </div>
      </td>
      <td className="px-4 py-2 text-right">
        {actionError && <span className="mr-2 text-xs u-danger">{actionError}</span>}
        <CapabilityGate capability="manageMembers" mode="disable">
          <Button variant="secondary" size="sm" disabled={busy || !canManage} onClick={remove}>Remove</Button>
        </CapabilityGate>
      </td>
    </tr>
  );
}

function UserPicker({ team, exclude, disabled, onPick }: { team: string; exclude: Set<string>; disabled: boolean; onPick: (member: OrgMemberView) => void }) {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<OrgMemberView[] | null>(null);

  React.useEffect(() => {
    const value = query.trim();
    if (!value) return;
    let cancelled = false;
    const id = setTimeout(() => {
      listOrgMembers(token, tenant, { q: value })
        .then((members) => { if (!cancelled) setResults(members); })
        .catch(() => { if (!cancelled) setResults([]); });
    }, 250);
    return () => { cancelled = true; clearTimeout(id); };
  }, [query, token, tenant]);

  const visibleResults = query.trim() ? results : null;
  const visible = (visibleResults ?? []).filter((member) => !exclude.has(member.userId));
  return (
    <div className="relative flex-1 space-y-1.5">
      <label className="form-label" htmlFor={`picker-${team}`}>Add member</label>
      <Input id={`picker-${team}`} value={query} onChange={setQuery} placeholder="Search org members by email or name" disabled={disabled} />
      {visibleResults !== null && !disabled && (
        <ul className="absolute z-10 mt-1 w-full rounded-md border u-base shadow-md">
          {visible.length === 0 && <li className="px-3 py-2 text-sm u-muted">No matching org members</li>}
          {visible.map((member) => (
            <li key={member.userId}>
              <button type="button" className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:u-raised/50" onClick={() => { onPick(member); setQuery(""); setResults(null); }}>
                <span>{member.displayName}</span><span className="text-xs u-muted">{member.email}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TeamMembersPanel({ team, canManage }: { team: Team; canManage: boolean }) {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const { data: members, loading, error, refetch } = useAsyncResource((t) => listTeamMembers(t, tenant, team.name), [tenant, team.name]);
  const [busy, setBusy] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [addError, setAddError] = React.useState<unknown>(null);

  const add = async (member: OrgMemberView) => {
    setActionError(null);
    setAddError(null);
    setBusy(true);
    try {
      await addTeamMember(token, tenant, team.name, member.userId);
      refetch();
    } catch (error) {
      setAddError(error);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (subject: string) => {
    setActionError(null);
    try {
      await removeTeamMember(token, tenant, team.name, subject);
      refetch();
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : "Failed to remove member");
    }
  };

  if (error) return <p className="px-4 py-3 text-sm u-danger">Failed to load team members: {error.message}</p>;
  if (loading && !members) return <LoadingState label="Loading members…" />;
  return (
    <div className="space-y-2 px-4 py-3">
      {members && members.length === 0 && <p className="text-sm u-muted">No members in this team.</p>}
      {members && members.length > 0 && (
        <ul className="space-y-1">
          {members.map((member) => (
            <li key={member.userId} className="flex items-center justify-between text-sm">
              <span>{member.displayName} <span className="text-xs u-muted">{member.email}</span></span>
              <CapabilityGate capability="manageTeams" mode="disable"><Button variant="secondary" size="sm" onClick={() => remove(member.userId)}>Remove</Button></CapabilityGate>
            </li>
          ))}
        </ul>
      )}
      {actionError && <p className="text-sm u-danger">{actionError}</p>}
      {addError != null && <ActionErrorNotice error={addError} fallback="Failed to add member" />}
      <UserPicker team={team.name} exclude={new Set((members ?? []).map((member) => member.userId))} disabled={!canManage || busy} onPick={add} />
    </div>
  );
}

function TeamsSection() {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const { canManageTeams } = useOrgCapabilities();
  const { data: teams, loading, error, refetch } = useAsyncResource((t) => listTeams(t, tenant), [tenant]);
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setActionError(null);
    setCreating(true);
    try {
      await createTeam(token, tenant, { name });
      setName("");
      refetch();
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : "Failed to create team");
    } finally {
      setCreating(false);
    }
  };

  const remove = async (teamName: string) => {
    setActionError(null);
    try {
      await deleteTeam(token, tenant, teamName);
      if (expanded === teamName) setExpanded(null);
      refetch();
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : "Failed to delete team");
    }
  };

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Teams</h2>
        <p className="text-sm u-muted">Pure team membership. Manage resource access separately through IAM RoleBindings.</p>
      </div>
      {error && <Card><div className="card-body">Failed to load teams: {error.message}</div></Card>}
      {!error && loading && !teams && <LoadingState label="Loading teams…" />}
      {!error && teams && teams.length === 0 && <Card><div className="card-body">No teams in this organization.</div></Card>}
      {teams && teams.length > 0 && (
        <div className="space-y-2">
          {teams.map((team) => (
            <Card key={team.id}>
              <div className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{team.displayName || team.name}</p>
                  <p className="text-xs u-muted">{team.name}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setExpanded(expanded === team.name ? null : team.name)}>{expanded === team.name ? "Hide members" : "Members"}</Button>
                  <CapabilityGate capability="manageTeams" mode="disable"><Button variant="secondary" size="sm" onClick={() => remove(team.name)}>Delete</Button></CapabilityGate>
                </div>
              </div>
              {expanded === team.name && <div className="border-t"><TeamMembersPanel team={team} canManage={canManageTeams} /></div>}
            </Card>
          ))}
        </div>
      )}
      {actionError && <p className="text-sm u-danger">{actionError}</p>}
      <Card>
        <div className="card-header"><h2 className="mono-label">Create team</h2></div>
        <div className="card-body">
          <form className="flex max-w-xl items-end gap-2" onSubmit={create}>
            <div className="flex-1 space-y-1.5">
              <label className="form-label" htmlFor="team-name">Name</label>
              <Input id="team-name" value={name} onChange={setName} placeholder="lowercase-with-dashes" disabled={!canManageTeams} required />
            </div>
            <CapabilityGate capability="manageTeams" mode="disable"><Button type="submit" disabled={creating || !canManageTeams}>{creating ? "Creating…" : "Create"}</Button></CapabilityGate>
          </form>
        </div>
      </Card>
    </section>
  );
}

export function MembersTab() {
  const { tenant } = useTenant();
  const { canManageMembers } = useOrgCapabilities();
  const { data: members, loading, error, refetch } = useAsyncResource((t) => listOrgMembers(t, tenant), [tenant]);
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Members</h2>
          <p className="text-sm u-muted">Organization and team membership, independent of IAM RoleBindings.{!canManageMembers && <Badge variant="neutral" className="ml-2">Read-only</Badge>}</p>
        </div>
        {error && <Card><div className="card-body">Failed to load members: {error.message}</div></Card>}
        {!error && loading && !members && <LoadingState label="Loading members…" />}
        {!error && members && members.length === 0 && <Card><div className="card-body">No members in this organization.</div></Card>}
        {members && members.length > 0 && (
          <div className="overflow-x-auto rounded-lg border" role="region" aria-label="Organization members" tabIndex={0}>
            <table className="w-full text-sm">
              <thead className="u-raised/50 text-left text-xs u-muted"><tr><th className="px-4 py-2 font-medium">Name</th><th className="px-4 py-2 font-medium">Email</th><th className="px-4 py-2 font-medium">Teams</th><th className="px-4 py-2" /></tr></thead>
              <tbody>{members.map((member) => <MemberRow key={member.userId} member={member} canManage={canManageMembers} onChanged={refetch} />)}</tbody>
            </table>
          </div>
        )}
        <InviteForm disabled={!canManageMembers} onDone={refetch} />
      </section>
      <TeamsSection />
    </div>
  );
}
