import * as React from "react";
import { useConfirm } from "@/components/confirm";

import { useAsyncResource } from "@/api/hooks";
import {
  assignPolicyPack,
  createPolicyPack,
  listPolicyPacks,
  unassignPolicyPack,
} from "@/api/policies";
import { useAuth } from "@/auth/auth-context";
import type { components } from "@/api/__generated__/schema";
import { Badge } from "7k-design-system/react";
import { Button } from "7k-design-system/react";
import { Card } from "7k-design-system/react";
import { Input } from "7k-design-system/react";
import { formatRelative } from "@/lib/time";
import {
  CapabilityGate,
  useOrgCapabilities,
} from "@/pages/settings/components/capability-gate";
import { PageHeader } from "@/components/page-header";
import { useTenant } from "@/tenant/tenant-context";
import { LoadingState } from "@/components/loading";
import { ActionErrorNotice } from "@/components/limit-exceeded";

type PolicyPack = components["schemas"]["PolicyPack"];
type PolicyAssignment = components["schemas"]["PolicyAssignment"];

export function PolicyPacksPage() {
  const [confirm, confirmDialog] = useConfirm();
  const { tenant } = useTenant();
  const { token } = useAuth();
  const { canWriteSettings } = useOrgCapabilities();
  const {
    data: packs,
    loading,
    error,
    refetch,
  } = useAsyncResource((t) => listPolicyPacks(t, tenant), [tenant]);

  const [showCreate, setShowCreate] = React.useState(false);
  const [assigningPackId, setAssigningPackId] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<unknown>(null);
  const [actionFallback, setActionFallback] = React.useState("Request failed");
  const [assignments, setAssignments] = React.useState<PolicyAssignment[]>([]);

  const [name, setName] = React.useState("");
  const [engine, setEngine] = React.useState("kyverno");
  const [version, setVersion] = React.useState("");
  const [ociRef, setOciRef] = React.useState("");
  const [manifests, setManifests] = React.useState("");

  const [targetType, setTargetType] = React.useState("clusterset");
  const [targetId, setTargetId] = React.useState("");

  const fail = (err: unknown, fallback: string) => {
    setActionFallback(fallback);
    setActionError(err);
  };

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    let parsedManifests: unknown;
    try {
      parsedManifests = manifests.trim() ? JSON.parse(manifests) : [];
    } catch {
      setActionFallback("Manifests must be valid JSON.");
      setActionError("Manifests must be valid JSON.");
      return;
    }
    try {
      await createPolicyPack(token, tenant, {
        name,
        engine,
        version,
        ociRef: ociRef || undefined,
        manifests: parsedManifests,
      });
      setShowCreate(false);
      setName("");
      setVersion("");
      setOciRef("");
      setManifests("");
      refetch();
    } catch (err) {
      fail(err, "Failed to create policy pack");
    }
  };

  const submitAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningPackId) return;
    setActionError(null);
    try {
      const assignment = await assignPolicyPack(token, tenant, assigningPackId, {
        targetType,
        targetId,
      });
      setAssignments((prev) => [...prev, assignment]);
      setAssigningPackId(null);
      setTargetId("");
    } catch (err) {
      fail(err, "Failed to assign policy pack");
    }
  };

  const removeAssignment = async (assignment: PolicyAssignment) => {
    if (
      !(await confirm({
        title: "Remove pack assignment",
        body: `Remove assignment of this pack to ${assignment.targetType} "${assignment.targetId}"?`,
        confirmLabel: "Remove",
      }))
    ) {
      return;
    }
    setActionError(null);
    try {
      await unassignPolicyPack(token, tenant, assignment.packId, assignment.id);
      setAssignments((prev) => prev.filter((a) => a.id !== assignment.id));
    } catch (err) {
      fail(err, "Failed to remove assignment");
    }
  };

  return (
    <div className="space-y-4">
      {confirmDialog}
      <PageHeader
        breadcrumb="Govern / Settings / Policies / Packs"
        title="Policy packs"
        lede="Kyverno / CEL-VAP policy packs available to this organization (org and platform-global)."
        actions={
          <CapabilityGate
            capability="admin"
            fallback={
              <span className="text-xs u-muted">Read-only (org viewer)</span>
            }
          >
            <Button onClick={() => setShowCreate((v) => !v)}>
              {showCreate ? "Cancel" : "New pack"}
            </Button>
          </CapabilityGate>
        }
      />

      {error && (
        <Card>
          <div className="card-body">
            Failed to load policy packs: {error.message}
          </div>
        </Card>
      )}

      {!error && loading && !packs && (
        <LoadingState label="Loading policy packs…" />
      )}

      {actionError != null && (
        <Card>
          <div className="card-body"><ActionErrorNotice error={actionError} fallback={actionFallback} /></div>
        </Card>
      )}

      {showCreate && canWriteSettings && (
        <Card>
          <div className="card-body">
            <form className="space-y-3" onSubmit={submitCreate}>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="form-label" htmlFor="pack-name">Name</label>
                  <Input
                    id="pack-name"
                    value={name}
                    onChange={(v) => setName(v)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="form-label" htmlFor="pack-version">Version</label>
                  <Input
                    id="pack-version"
                    value={version}
                    onChange={(v) => setVersion(v)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="form-label" htmlFor="pack-engine">Engine</label>
                  <select
                    id="pack-engine"
                    className="select-native"
                    value={engine}
                    onChange={(e) => setEngine(e.target.value)}
                  >
                    <option value="kyverno">kyverno</option>
                    <option value="cel-vap">cel-vap</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="form-label" htmlFor="pack-oci">OCI reference (optional)</label>
                  <Input
                    id="pack-oci"
                    value={ociRef}
                    onChange={(v) => setOciRef(v)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="form-label" htmlFor="pack-manifests">Manifests (JSON)</label>
                <textarea
                  id="pack-manifests"
                  className="textarea font-mono text-xs"
                  value={manifests}
                  onChange={(e) => setManifests(e.target.value)}
                  placeholder="[]"
                />
              </div>
              <Button type="submit">Create pack</Button>
            </form>
          </div>
        </Card>
      )}

      {!error && packs && packs.length === 0 && (
        <Card>
          <div className="card-body">
            No policy packs available yet.
          </div>
        </Card>
      )}

      {packs && packs.length > 0 && (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="u-raised/50 text-left text-xs u-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Engine</th>
                <th className="px-4 py-2 font-medium">Version</th>
                <th className="px-4 py-2 font-medium">Source</th>
                <th className="px-4 py-2 font-medium">Created</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {packs.map((pack: PolicyPack) => (
                <React.Fragment key={pack.id}>
                  <tr className="border-t hover:u-raised/30">
                    <td className="px-4 py-2 font-medium">{pack.name}</td>
                    <td className="px-4 py-2 font-mono text-xs">{pack.engine}</td>
                    <td className="px-4 py-2 font-mono text-xs">{pack.version}</td>
                    <td className="px-4 py-2">
                      {pack.orgId ? (
                        <Badge variant="neutral">Org</Badge>
                      ) : (
                        <Badge variant="neutral">Platform</Badge>
                      )}
                    </td>
                    <td className="px-4 py-2 text-xs u-muted">
                      {formatRelative(pack.createdAt)}
                    </td>
                    <td className="px-4 py-2">
                      <CapabilityGate capability="admin">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setAssigningPackId((cur) =>
                              cur === pack.id ? null : pack.id,
                            )
                          }
                        >
                          Assign
                        </Button>
                      </CapabilityGate>
                    </td>
                  </tr>
                  {assigningPackId === pack.id && (
                    <tr className="border-t u-raised/20">
                      <td colSpan={6} className="px-4 py-3">
                        <form
                          className="flex flex-wrap items-end gap-3"
                          onSubmit={submitAssign}
                        >
                          <div className="space-y-1.5">
                            <label className="form-label" htmlFor={`assign-type-${pack.id}`}>Target type</label>
                            <select
                              id={`assign-type-${pack.id}`}
                              className="select-native"
                              value={targetType}
                              onChange={(e) => setTargetType(e.target.value)}
                            >
                              <option value="clusterset">clusterset</option>
                              <option value="tenant">tenant</option>
                              <option value="cluster">cluster</option>
                            </select>
                          </div>
                          <div className="min-w-56 flex-1 space-y-1.5">
                            <label className="form-label" htmlFor={`assign-target-${pack.id}`}>Target ID</label>
                            <Input
                              id={`assign-target-${pack.id}`}
                              value={targetId}
                              onChange={(v) => setTargetId(v)}
                              required
                            />
                          </div>
                          <Button type="submit" size="sm">
                            Assign pack
                          </Button>
                        </form>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {assignments.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium">Assignments (this session)</h2>
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-sm">
              <thead className="u-raised/50 text-left text-xs u-muted">
                <tr>
                  <th className="px-4 py-2 font-medium">Pack</th>
                  <th className="px-4 py-2 font-medium">Target</th>
                  <th className="px-4 py-2 font-medium">State</th>
                  <th className="px-4 py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((a) => (
                  <tr key={a.id} className="border-t">
                    <td className="px-4 py-2 font-mono text-xs">{a.packId}</td>
                    <td className="px-4 py-2 font-mono text-xs">
                      {a.targetType}/{a.targetId}
                    </td>
                    <td className="px-4 py-2">{a.state}</td>
                    <td className="px-4 py-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeAssignment(a)}
                      >
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
