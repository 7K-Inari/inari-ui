import * as React from "react";
import { Link } from "react-router-dom";

import { listTemplates } from "@/api/templates";
import { useAsyncResource } from "@/api/hooks";
import { TemplateScopeBadge } from "@/components/templates/template-scope-badge";
import { SourceBadge } from "@/components/catalog/source-badge";
import { PageHeader } from "@/components/page-header";
import { Badge, Card, Input } from "7k-design-system/react";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";
import { LoadingState } from "@/components/loading";

export function TemplateListPage() {
  const { tenant } = useTenant();
  const templates = useAsyncResource((token) => listTemplates(token, tenant), [tenant]);
  const [query, setQuery] = React.useState("");
  const [activeTag, setActiveTag] = React.useState<string | null>(null);

  const items = React.useMemo(() => templates.data ?? [], [templates.data]);
  const tagFilters = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const template of items) {
      for (const tag of new Set(template.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [items]);
  const selectedTag = activeTag && tagFilters.some(([tag]) => tag === activeTag) ? activeTag : null;
  const normalizedQuery = query.trim().toLowerCase();
  const visible = items.filter((template) => {
    const matchesQuery =
      !normalizedQuery ||
      [template.displayName, template.description, ...template.tags].some((value) =>
        value.toLowerCase().includes(normalizedQuery),
      );
    return matchesQuery && (!selectedTag || template.tags.includes(selectedTag));
  });

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb="Deliver / Templates" title="Templates" />

      {templates.error && (
        <Card>
          <div className="card-body">
            Failed to load templates: {templates.error.message}
          </div>
        </Card>
      )}

      {templates.loading && !templates.data && (
        <LoadingState label="Loading templates…" />
      )}

      {templates.data && items.length === 0 && (
        <Card>
          <div className="card-body">
            No templates published yet.
          </div>
        </Card>
      )}

      {items.length > 0 && (
        <div className="space-y-3">
          <div className="max-w-xl">
            <Input
              aria-label="Search templates"
              value={query}
              onChange={setQuery}
              placeholder="Search templates…"
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter templates by tag">
            <button
              type="button"
              className={selectedTag === null ? "tag tag-outlined" : "tag"}
              aria-pressed={selectedTag === null}
              onClick={() => setActiveTag(null)}
            >
              All ({items.length})
            </button>
            {tagFilters.map(([tag, count]) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  className={active ? "tag tag-outlined" : "tag"}
                  aria-pressed={active}
                  onClick={() => setActiveTag(active ? null : tag)}
                >
                  {tag} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {items.length > 0 && visible.length === 0 && (
        <Card>
          <div className="card-body">No templates match the current search or filters.</div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {visible.map((template) => (
          <Card key={template.id} className="flex flex-col">
            <div className="card-header">
              <div className="flex items-center justify-between gap-2">
                <h2 className="mono-label">{template.displayName}</h2>
                <span className="text-xs u-muted">v{template.version}</span>
              </div>
              <p className="card-lede">{template.description}</p>
            </div>
            <div className="card-body flex flex-1 flex-col">
              <div className="flex flex-wrap gap-1">
                <SourceBadge sourceId={template.sourceId} trustTier={template.trustTier} unsigned={template.unsigned} sourceState={template.sourceState} />
                <TemplateScopeBadge scope={template.scope} />
                {[...new Set(template.tags)].map((tag) => (
                  <Badge key={tag} variant="neutral">
                    {tag}
                  </Badge>
                ))}
              </div>
              <div className="mt-auto flex justify-end pt-3">
                <Link
                  to={tenantLink(tenant, `templates/${template.id}/scaffold`)}
                  className="btn btn-primary btn-sm"
                >
                  Scaffold
                </Link>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
