export type ObservabilitySelection = {
  folder?: string;
  datasource?: string;
  evaluation?: string;
};

export function observabilitySelection(value: unknown): ObservabilitySelection {
  if (typeof value !== "object" || value === null) return {};
  const selection = value as Record<string, unknown>;
  return {
    folder: typeof selection.folder === "string" ? selection.folder : undefined,
    datasource: typeof selection.datasource === "string" ? selection.datasource : undefined,
    evaluation: typeof selection.evaluation === "string" ? selection.evaluation : undefined,
  };
}

export function qualifiedItemId(itemId: string | undefined, sourceId: string | undefined): string {
  if (!itemId) return "Unknown item";
  if (!sourceId || itemId.includes("/")) return itemId;
  return `${sourceId}/${itemId}`;
}
