import * as React from "react";
import { Link, useParams } from "react-router-dom";

import { ApiError } from "@/api/client";
import { ActionErrorNotice } from "@/components/limit-exceeded";
import {
  getRollout,
  listRolloutTargets,
  rollbackRollout,
  type Rollout,
  type RolloutTarget,
} from "@/api/fleet";
import { useAsyncResource } from "@/api/hooks";
import { useAuth } from "@/auth/auth-context";
import { Badge, Button, Card, Progress } from "7k-design-system/react";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";
import { LoadingState } from "@/components/loading";
import { PageHeader } from "@/components/page-header";

const TARGET_STATUS_VARIANT: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  healthy: "success",
  deployed: "success",
  deploying: "warning",
  running: "warning",
  failed: "danger",
  pending: "neutral",
};

const GATE_VARIANT: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  approval: "warning",
  auto: "neutral",
};

interface RolloutWithTargets {
  rollout: Rollout;
  targets: RolloutTarget[];
}

function StageCard({
  index,
  stage,
  targets,
}: {
  index: number;
  stage: Rollout["stages"][number];
  targets: RolloutTarget[];
}) {
  const stageTargets = targets.filter((t) => t.stage === index);

  return (
    <Card>
      <div className="card-header">
        <div className="flex items-center justify-between gap-2">
          <h2 className="mono-label">
            {stage.name}{" "}
            <span className="text-xs u-muted">
              max {stage.maxConcurrency} concurrent
            </span>
          </h2>
          <div className="flex items-center gap-2">
            {stage.gates.map((gate) => (
              <Badge key={`${gate.type}-${gate.when}`} variant={GATE_VARIANT[gate.type] ?? "neutral"}>
                {gate.type} gate ({gate.when}
                {gate.waitSeconds != null ? `, ${gate.waitSeconds}s` : ""})
              </Badge>
            ))}
          </div>
        </div>
      </div>
      <div className="card-body">
        <table className="w-full text-sm">
          <thead className="text-left text-xs u-muted">
            <tr>
              <th className="py-1 pr-4 font-medium">Cluster</th>
              <th className="py-1 pr-4 font-medium">Status</th>
              <th className="py-1 font-medium">Observed health</th>
            </tr>
          </thead>
          <tbody>
            {stageTargets.length === 0 ? (
              <tr>
                <td className="py-1.5 u-muted" colSpan={3}>
                  No targets assigned to this stage yet.
                </td>
              </tr>
            ) : (
              stageTargets.map((target) => (
                <tr key={target.clusterId} className="border-t">
                  <td className="py-1.5 pr-4 font-mono text-xs">{target.clusterId}</td>
                  <td className="py-1.5 pr-4">
                    <Badge variant={TARGET_STATUS_VARIANT[target.status] ?? "neutral"}>
                      {target.status}
                    </Badge>
                  </td>
                  <td className="py-1.5 u-muted">
                    {target.observedHealth ?? "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function RolloutDetailPage() {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const { rolloutId } = useParams<{ rolloutId: string }>();
  const [actionError, setActionError] = React.useState<unknown>(null);

  const [terminal, setTerminal] = React.useState(false);
  const resource = useAsyncResource<RolloutWithTargets>(
    async (t) => {
      const [rollout, targets] = await Promise.all([
        getRollout(t, tenant, rolloutId!),
        listRolloutTargets(t, tenant, rolloutId!),
      ]);
      // Stop live polling after an async terminal-state response, not through
      // a synchronous state write in an effect.
      if (rollout.state === "completed" || rollout.state === "failed" || rollout.state === "rolled-back") {
        setTerminal(true);
      }
      return { rollout, targets };
    },
    [rolloutId, tenant],
    { refetchIntervalMs: 1_000, enabled: Boolean(rolloutId) && !terminal },
  );

  if (resource.error) {
    const notFound = resource.error instanceof ApiError && resource.error.status === 404;
    return (
      <div className="space-y-3">
        <p className="text-sm u-danger">
          {notFound ? "Rollout not found." : `Failed to load rollout: ${resource.error.message}`}
        </p>
        <Link to={tenantLink(tenant, "fleet")} className="btn btn-secondary">Back to fleet</Link>
      </div>
    );
  }

  if (resource.loading && !resource.data) {
    return <LoadingState label="Loading rollout…" />;
  }
  if (!resource.data) return null;
  const data = resource.data.rollout;
  const targets = resource.data.targets;

  const healthy = targets.filter((t) => t.status === "healthy").length;

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Operate / Fleet / Rollouts"
        title={data.name}
        lede={`${data.target.kind} ${data.target.name}@${data.target.version} · stage ${Math.min(data.currentStage + 1, data.stages.length)}/${data.stages.length}`}
        stackActionsOnMobile
        actions={
          <>
            <Link to={tenantLink(tenant, "fleet")} className="btn btn-secondary btn-sm">
              Back to fleet
            </Link>
            <Badge
              variant={
                data.state === "completed"
                  ? "success"
                  : data.state === "failed"
                    ? "danger"
                    : "warning"
              }
            >
              {data.state}
            </Badge>
            {(data.state === "running" ||
              data.state === "waiting-approval" ||
              data.state === "failed") && (
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  setActionError(null);
                  try {
                    await rollbackRollout(token, tenant, data.id);
                    resource.refetch();
                  } catch (err) {
                    setActionError(err);
                  }
                }}
              >
                Roll back
              </Button>
            )}
          </>
        }
      />
      {actionError != null && <ActionErrorNotice error={actionError} fallback="Rollback failed" />}

      {data.state === "waiting-approval" && (
        <p className="text-sm u-muted">
          This rollout is waiting on an approval gate — decide the linked approval request in
          the Approvals inbox to continue.
        </p>
      )}

      <Card>
        <div className="card-header">
          <h2 className="mono-label">Progress</h2>
        </div>
        <div className="card-body space-y-2">
          <Progress
            value={healthy}
            max={Math.max(targets.length, 1)}
            variant="accent"
            aria-label="Rollout health"
          />
          <p className="text-sm u-muted">
            {healthy}/{targets.length} clusters healthy
          </p>
        </div>
      </Card>

      <div className="space-y-3">
        {data.stages.map((stage, index) => (
          <StageCard key={stage.name} index={index} stage={stage} targets={targets} />
        ))}
      </div>
    </div>
  );
}
