import { Download } from "lucide-react";
import * as React from "react";

import { exportAuditEvents, listAuditEventsPage } from "@/api/audit";
import type { AuditEvent, AuditFilters } from "@/api/audit";
import { useAsyncResource } from "@/api/hooks";
import { useAuth } from "@/auth/auth-context";
import { Badge, Button, Card, DataTable, Input } from "7k-design-system/react";
import { formatRelative } from "@/lib/time";
import { useTenant } from "@/tenant/tenant-context";
import { LoadingState } from "@/components/loading";
import { PageHeader } from "@/components/page-header";

const EMPTY_FILTERS: AuditFilters = {};
const PAGE_SIZE = 50;

export function AuditLogPage() {
  const { tenant } = useTenant();
  return <AuditLogPageContent key={tenant} />;
}

function AuditLogPageContent() {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const [draft, setDraft] = React.useState<AuditFilters>(EMPTY_FILTERS);
  const [filters, setFilters] = React.useState<AuditFilters>(EMPTY_FILTERS);
  const [exporting, setExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(0);
  const [cursorHistory, setCursorHistory] = React.useState<Array<string | undefined>>([undefined]);
  const cursor = cursorHistory[page];

  const { data: pageData, loading, error } = useAsyncResource(
    (t) => listAuditEventsPage(t, tenant, { ...filters, limit: PAGE_SIZE, cursor }),
    [tenant, filters, cursor],
  );

  function resetPagination() {
    setPage(0);
    setCursorHistory([undefined]);
  }

  function apply() {
    resetPagination();
    setFilters({ ...draft });
  }

  function reset() {
    resetPagination();
    setDraft(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
  }

  async function exportCsv() {
    setExporting(true);
    setExportError(null);
    try {
      const csv = await exportAuditEvents(token, tenant, filters);
      if (typeof document === "undefined" || typeof URL.createObjectURL !== "function") return;
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `audit-${tenant}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL?.(url), 1000);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(false);
    }
  }

  const items = pageData?.events ?? [];
  const nextCursor = pageData?.nextCursor;

  function nextPage() {
    if (!nextCursor) return;
    setCursorHistory((current) => {
      const next = current.slice(0, page + 1);
      next[page + 1] = nextCursor;
      return next;
    });
    setPage((current) => current + 1);
  }

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Govern / Audit Log"
        title="Audit log"
        lede="Every control-plane action for this tenant."
        actions={
          <Button variant="secondary" size="sm" disabled={exporting} onClick={() => void exportCsv()}>
            <Download aria-hidden />
            Export CSV
          </Button>
        }
      />

      {exportError && <p className="text-sm u-danger">{exportError}</p>}

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label className="form-label" htmlFor="audit-actor">Actor</label>
          <Input
            id="audit-actor"
            value={draft.actor ?? ""}
            onChange={(v) => setDraft((d) => ({ ...d, actor: v }))}
            placeholder="jane@acme.example"
            className="w-56"
          />
        </div>
        <div className="space-y-1">
          <label className="form-label" htmlFor="audit-action">Action</label>
          <Input
            id="audit-action"
            value={draft.action ?? ""}
            onChange={(v) => setDraft((d) => ({ ...d, action: v }))}
            placeholder="deploy.create"
            className="w-48 font-mono"
          />
        </div>
        <div className="space-y-1">
          <label className="form-label" htmlFor="audit-object-type">Object type</label>
          <Input
            id="audit-object-type"
            value={draft.objectType ?? ""}
            onChange={(v) => setDraft((d) => ({ ...d, objectType: v }))}
            placeholder="instance"
            className="w-40"
          />
        </div>
        <div className="space-y-1">
          <label className="form-label" htmlFor="audit-from">From</label>
          <Input
            id="audit-from"
            type="datetime-local"
            value={draft.from ?? ""}
            onChange={(v) => setDraft((d) => ({ ...d, from: v }))}
          />
        </div>
        <div className="space-y-1">
          <label className="form-label" htmlFor="audit-to">To</label>
          <Input
            id="audit-to"
            type="datetime-local"
            value={draft.to ?? ""}
            onChange={(v) => setDraft((d) => ({ ...d, to: v }))}
          />
        </div>
        <Button size="sm" onClick={apply}>
          Apply
        </Button>
        <Button size="sm" variant="ghost" onClick={reset}>
          Reset
        </Button>
      </div>

      {error && (
        <Card>
          <div className="card-body">
            Failed to load audit events: {error.message}
          </div>
        </Card>
      )}

      {!error && loading && !pageData && (
        <LoadingState label="Loading audit events…" />
      )}

      {!error && pageData && items.length === 0 && (
        <Card>
          <div className="card-body">
            No audit events match these filters.
          </div>
        </Card>
      )}

      {items.length > 0 && (
        <DataTable<AuditEvent>
          columns={[
            {
              key: "at",
              label: "Time",
              mono: true,
              render: (event) => <span title={event.at}>{formatRelative(event.at)}</span>,
            },
            { key: "actor", label: "Actor", mono: true },
            {
              key: "action",
              label: "Action",
              render: (event) => <Badge variant="info">{event.action}</Badge>,
            },
            {
              key: "object",
              label: "Object",
              mono: true,
              render: (event) => `${event.objectType}/${event.objectName}`,
            },
            { key: "detail", label: "Detail" },
          ]}
          rows={items}
          rowKey="id"
        />
      )}

      {(page > 0 || nextCursor) && (
        <div className="flex items-center justify-between text-sm u-muted">
          <span>Page {page + 1}</span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={page === 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={!nextCursor}
              onClick={nextPage}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
