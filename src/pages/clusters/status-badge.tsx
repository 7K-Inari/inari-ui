import { Badge } from "7k-design-system/react";

import type { ClusterStatus } from "@/api/types";
import { statusToBadge, statusToDot } from "@/lib/status-badges";

const STATUS_LABEL: Record<ClusterStatus, string> = {
  connected: "Connected",
  pending: "Pending",
  pending_approval: "Pending approval",
  degraded: "Degraded",
  cordoned: "Cordoned",
  revoked: "Revoked",
  decommissioned: "Decommissioned",
  disconnected: "Disconnected",
};

export function ClusterStatusBadge({ status }: { status: ClusterStatus }) {
  return (
    <Badge variant={statusToBadge(status)} data-testid={`status-${status}`}>
      {STATUS_LABEL[status]}
    </Badge>
  );
}

export function ClusterStatusDot({ status }: { status: ClusterStatus }) {
  return (
    <span
      className="inline-flex items-center gap-2 font-mono text-xs"
      data-testid={`status-${status}`}
    >
      <span className={`status-dot ${statusToDot(status)}`} aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}
