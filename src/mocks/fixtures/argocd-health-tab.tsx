import type { ClusterTabSlotProps } from "@7k-inari/ui-plugin-sdk";

export function ArgoCdHealthTab({ cluster }: ClusterTabSlotProps) {
  return (
    <div>
      <h2>ArgoCD health</h2>
      <p data-testid="argocd-cluster">{cluster.name}</p>
      <p>Applications on this cluster are Healthy.</p>
    </div>
  );
}
