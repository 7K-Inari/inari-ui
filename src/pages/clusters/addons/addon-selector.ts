import type { ClusterSummary } from "@/api/types";

// Fleet membership is computed by Inari server-side as an equality match of
// the selector against cluster labels. The preview mirrors that semantics.
export function selectorMatches(
  selector: Record<string, string>,
  cluster: ClusterSummary,
): boolean {
  return Object.entries(selector).every(([key, value]) => cluster.labels[key] === value);
}
