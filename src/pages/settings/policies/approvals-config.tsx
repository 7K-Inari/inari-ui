import * as React from "react";
import { Link } from "react-router-dom";

import { ActionErrorNotice } from "@/components/limit-exceeded";
import { useAsyncResource } from "@/api/hooks";
import {
  getApprovalConfig,
  putApprovalConfig,
  type ApprovalConfig,
  type ApprovalThreshold,
  type ApproverGroup,
  type AutoApproveRule,
  type ConfigOutputBody,
} from "@/api/policies";
import { useAuth } from "@/auth/auth-context";
import { Button, Card, Input } from "7k-design-system/react";
import { formatRelative } from "@/lib/time";
import {
  CapabilityGate,
  useOrgCapabilities,
} from "@/pages/settings/components/capability-gate";
import { PageHeader } from "@/components/page-header";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";
import { LoadingState } from "@/components/loading";

const POLICY_OPTIONS = [
  { value: "auto", label: "Automatic" },
  { value: "peer", label: "Peer approval" },
  { value: "platform-admin", label: "Platform admin approval" },
];

function positiveDuration(value: string): boolean {
  return (
    /^(?:\d+(?:\.\d+)?(?:ns|us|µs|μs|ms|s|m|h))+$/.test(value) &&
    /[1-9]/.test(value)
  );
}

function validateConfig(config: ApprovalConfig): string | null {
  if (!POLICY_OPTIONS.some((option) => option.value === config.defaultPolicy)) {
    return "Choose a valid default approval policy.";
  }
  if (!positiveDuration(config.approvalTtl)) {
    return "Enter a positive Go duration, such as 168h0m0s.";
  }
  for (const [index, threshold] of (config.thresholds ?? []).entries()) {
    if (!threshold.kind.trim()) return `Threshold ${index + 1} needs a kind.`;
    if (!Number.isFinite(threshold.gt) || threshold.gt < 0) {
      return `Threshold ${index + 1} needs a finite, non-negative greater-than value.`;
    }
    if (!POLICY_OPTIONS.some((option) => option.value === threshold.policy)) {
      return `Threshold ${index + 1} needs a valid policy.`;
    }
  }
  for (const [index, group] of (config.approverGroups ?? []).entries()) {
    if (!group.name.trim()) return `Approver group ${index + 1} needs a name.`;
    if (!group.subjects?.length || group.subjects.some((subject) => !subject.trim())) {
      return `Approver group ${index + 1} needs at least one non-blank subject.`;
    }
  }
  for (const [index, rule] of (config.autoApprove ?? []).entries()) {
    if (!rule.kind.trim()) return `Auto-approve rule ${index + 1} needs a kind.`;
    if (!rule.itemIds?.length || rule.itemIds.some((itemId) => !itemId.trim())) {
      return `Auto-approve rule ${index + 1} needs at least one non-blank item ID.`;
    }
  }
  return null;
}

function replacementConfig(config: ApprovalConfig): ApprovalConfig {
  return {
    defaultPolicy: config.defaultPolicy,
    approvalTtl: config.approvalTtl,
    ...(config.iamFourEyes !== undefined ? { iamFourEyes: config.iamFourEyes } : {}),
    thresholds: (config.thresholds ?? []).map((threshold) => ({ ...threshold })),
    approverGroups: (config.approverGroups ?? []).map((group) => ({
      ...group,
      subjects: [...(group.subjects ?? [])],
    })),
    autoApprove: (config.autoApprove ?? []).map((rule) => ({
      ...rule,
      itemIds: [...(rule.itemIds ?? [])],
    })),
  };
}

export function ApprovalsConfigPage() {
  const { tenant } = useTenant();
  return <ApprovalsConfigForTenant key={tenant} tenant={tenant} />;
}

function ApprovalsConfigForTenant({ tenant }: { tenant: string }) {
  const { token } = useAuth();
  const { canWriteSettings } = useOrgCapabilities();
  const { data: fetched, loading, error, refetch } = useAsyncResource(
    (t) => getApprovalConfig(t, tenant),
    [tenant],
  );
  const [savedRecord, setSavedRecord] = React.useState<ConfigOutputBody | null>(null);
  const [draft, setDraft] = React.useState<ApprovalConfig | null>(null);
  const [actionError, setActionError] = React.useState<unknown>(null);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const pendingRef = React.useRef(false);

  const record = savedRecord ?? fetched;
  const effectiveConfig = draft ?? record?.config ?? null;
  const thresholds = effectiveConfig?.thresholds ?? [];
  const groups = effectiveConfig?.approverGroups ?? [];
  const rules = effectiveConfig?.autoApprove ?? [];
  const dirty = draft !== null;

  const edit = (updater: (config: ApprovalConfig) => ApprovalConfig) => {
    if (!effectiveConfig || !canWriteSettings || pendingRef.current) return;
    setDraft(updater(effectiveConfig));
    setActionError(null);
    setValidationError(null);
    setSaved(false);
  };

  const updateThreshold = (index: number, patch: Partial<ApprovalThreshold>) =>
    edit((config) => ({
      ...config,
      thresholds: (config.thresholds ?? []).map((threshold, current) =>
        current === index ? { ...threshold, ...patch } : threshold,
      ),
    }));

  const updateGroup = (index: number, patch: Partial<ApproverGroup>) =>
    edit((config) => ({
      ...config,
      approverGroups: (config.approverGroups ?? []).map((group, current) =>
        current === index ? { ...group, ...patch } : group,
      ),
    }));

  const updateRule = (index: number, patch: Partial<AutoApproveRule>) =>
    edit((config) => ({
      ...config,
      autoApprove: (config.autoApprove ?? []).map((rule, current) =>
        current === index ? { ...rule, ...patch } : rule,
      ),
    }));

  const reset = () => {
    if (pendingRef.current) return;
    setDraft(null);
    setActionError(null);
    setValidationError(null);
    setSaved(false);
  };

  const save = async () => {
    if (!effectiveConfig || !canWriteSettings || pendingRef.current) return;
    const validation = validateConfig(effectiveConfig);
    if (validation) {
      setValidationError(validation);
      setSaved(false);
      return;
    }
    pendingRef.current = true;
    setPending(true);
    setActionError(null);
    setValidationError(null);
    setSaved(false);
    try {
      const updated = await putApprovalConfig(
        token,
        tenant,
        replacementConfig(effectiveConfig),
      );
      setSavedRecord(updated);
      setDraft(null);
      setSaved(true);
      refetch();
    } catch (err) {
      setActionError(err);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  const disabled = !canWriteSettings || pending;

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Govern / Settings / Policies / Approvals"
        title="Approvals configuration"
        lede="Stored approval thresholds, approver groups, and auto-approve rules for this organization."
        actions={
          <CapabilityGate
            capability="admin"
            fallback={<span className="text-xs u-muted">Read-only (org viewer)</span>}
          >
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={reset} disabled={!dirty || pending}>
                Reset changes
              </Button>
              <Button onClick={save} disabled={!dirty || pending}>
                {pending ? "Saving…" : "Save configuration"}
              </Button>
            </div>
          </CapabilityGate>
        }
      />

      <p className="text-xs u-muted">
        Pending requests are decided on the{" "}
        <Link
          to={tenantLink(tenant, "approvals")}
          className="min-h-6 inline-flex items-center underline underline-offset-2 hover:u-fg"
        >
          approvals inbox
        </Link>
        .
      </p>
      <p className="text-xs u-muted">
        Deploy gating currently uses each catalog item&apos;s approval policy and the service TTL.
        Apart from IAM four-eyes, saving this configuration does not activate runtime threshold, group,
        auto-approve, default-policy, or per-organization TTL evaluation.
      </p>

      {error && (
        <Card>
          <div className="card-body">Failed to load approval config: {error.message}</div>
        </Card>
      )}
      {!error && loading && !record && <LoadingState label="Loading approval config…" />}
      {actionError != null && (
        <Card>
          <div className="card-body">
            <ActionErrorNotice error={actionError} fallback="Failed to save approval config" />
          </div>
        </Card>
      )}
      {validationError && <p role="alert" className="text-sm u-danger">{validationError}</p>}
      {saved && !dirty && (
        <Card>
          <div className="card-body">Configuration saved.</div>
        </Card>
      )}

      {record && effectiveConfig && (
        <div className="space-y-4">
          <Card>
            <div className="card-body grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="form-label" htmlFor="default-policy">Default approval policy</label>
                <select
                  id="default-policy"
                  className="select-native"
                  value={effectiveConfig.defaultPolicy}
                  disabled={disabled}
                  onChange={(event) => edit((config) => ({ ...config, defaultPolicy: event.target.value }))}
                >
                  {POLICY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="form-label" htmlFor="approval-ttl">Approval TTL (Go duration)</label>
                <Input
                  id="approval-ttl"
                  value={effectiveConfig.approvalTtl}
                  disabled={disabled}
                  onChange={(value) => edit((config) => ({ ...config, approvalTtl: value }))}
                  placeholder="168h0m0s"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="flex min-h-6 items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    className="checkbox h-6 w-6 shrink-0"
                    checked={effectiveConfig.iamFourEyes ?? false}
                    disabled={disabled}
                    onChange={(event) => edit((config) => ({ ...config, iamFourEyes: event.target.checked }))}
                  />
                  Require four-eyes approval for high-risk IAM changes
                </label>
                <p className="text-xs u-muted">
                  When enabled, a different authorized approver must review a high-risk IAM plan before it is applied.
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="card-body space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-medium">Thresholds</h2>
                {canWriteSettings && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pending}
                    onClick={() => edit((config) => ({
                      ...config,
                      thresholds: [...(config.thresholds ?? []), { kind: "", gt: 0, policy: "peer" }],
                    }))}
                  >
                    Add threshold
                  </Button>
                )}
              </div>
              {thresholds.length === 0 && <p className="text-sm u-muted">No thresholds.</p>}
              {thresholds.map((threshold, index) => (
                <div key={index} className="grid items-end gap-2 rounded-md border p-3 md:grid-cols-4">
                  <Input
                    label={`Threshold kind ${index + 1}`}
                    value={threshold.kind}
                    disabled={disabled}
                    onChange={(value) => updateThreshold(index, { kind: value })}
                  />
                  <Input
                    label={`Threshold greater than ${index + 1}`}
                    type="number"
                    min={0}
                    step="any"
                    value={String(threshold.gt)}
                    disabled={disabled}
                    onChange={(value) => updateThreshold(index, { gt: Number(value) })}
                  />
                  <div className="space-y-1.5">
                    <label className="form-label" htmlFor={`threshold-policy-${index}`}>Policy</label>
                    <select
                      id={`threshold-policy-${index}`}
                      aria-label={`Threshold policy ${index + 1}`}
                      className="select-native"
                      value={threshold.policy}
                      disabled={disabled}
                      onChange={(event) => updateThreshold(index, { policy: event.target.value })}
                    >
                      {POLICY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </div>
                  {canWriteSettings && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      aria-label={`Remove threshold ${index + 1}`}
                      onClick={() => edit((config) => ({
                        ...config,
                        thresholds: (config.thresholds ?? []).filter((_, current) => current !== index),
                      }))}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="card-body space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-medium">Approver groups</h2>
                {canWriteSettings && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pending}
                    onClick={() => edit((config) => ({
                      ...config,
                      approverGroups: [...(config.approverGroups ?? []), { name: "", subjects: [] }],
                    }))}
                  >
                    Add group
                  </Button>
                )}
              </div>
              {groups.length === 0 && <p className="text-sm u-muted">No approver groups.</p>}
              {groups.map((group, index) => (
                <div key={index} className="space-y-2 rounded-md border p-3">
                  <Input
                    label={`Group name ${index + 1}`}
                    value={group.name}
                    disabled={disabled}
                    onChange={(value) => updateGroup(index, { name: value })}
                  />
                  <div className="space-y-1.5">
                    <label className="form-label" htmlFor={`group-subjects-${index}`}>
                      Subjects (one per line)
                    </label>
                    <textarea
                      id={`group-subjects-${index}`}
                      aria-label={`Group subjects ${index + 1}`}
                      className="textarea min-h-20 font-mono text-xs"
                      value={(group.subjects ?? []).join("\n")}
                      disabled={disabled}
                      onChange={(event) => updateGroup(index, { subjects: event.target.value.split("\n") })}
                    />
                  </div>
                  {canWriteSettings && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      aria-label={`Remove group ${index + 1}`}
                      onClick={() => edit((config) => ({
                        ...config,
                        approverGroups: (config.approverGroups ?? []).filter((_, current) => current !== index),
                      }))}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="card-body space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-medium">Auto-approve rules</h2>
                {canWriteSettings && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pending}
                    onClick={() => edit((config) => ({
                      ...config,
                      autoApprove: [...(config.autoApprove ?? []), { kind: "", itemIds: [] }],
                    }))}
                  >
                    Add rule
                  </Button>
                )}
              </div>
              {rules.length === 0 && <p className="text-sm u-muted">No auto-approve rules.</p>}
              {rules.map((rule, index) => (
                <div key={index} className="space-y-2 rounded-md border p-3">
                  <Input
                    label={`Auto-approve kind ${index + 1}`}
                    value={rule.kind}
                    disabled={disabled}
                    onChange={(value) => updateRule(index, { kind: value })}
                  />
                  <div className="space-y-1.5">
                    <label className="form-label" htmlFor={`auto-item-ids-${index}`}>
                      Item IDs (one per line)
                    </label>
                    <textarea
                      id={`auto-item-ids-${index}`}
                      aria-label={`Auto-approve item IDs ${index + 1}`}
                      className="textarea min-h-20 font-mono text-xs"
                      value={(rule.itemIds ?? []).join("\n")}
                      disabled={disabled}
                      onChange={(event) => updateRule(index, { itemIds: event.target.value.split("\n") })}
                    />
                  </div>
                  {canWriteSettings && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      aria-label={`Remove rule ${index + 1}`}
                      onClick={() => edit((config) => ({
                        ...config,
                        autoApprove: (config.autoApprove ?? []).filter((_, current) => current !== index),
                      }))}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <p className="text-xs u-muted">
            {record.updatedAt === null
              ? "Built-in defaults; not saved yet."
              : `Last updated ${formatRelative(record.updatedAt)}`}
          </p>
        </div>
      )}
    </div>
  );
}
