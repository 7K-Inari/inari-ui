import { Alert, Badge, Button, Card, EmptyState } from "7k-design-system/react";

import {
  listOrganizationRiceRevisions,
  listPlatformRiceRevisions,
  type RiceProposal,
  type RiceRevision,
} from "@/api/rice";
import { useAsyncResource } from "@/api/hooks";
import { KeysetPaginationControls } from "@/components/keyset-pagination";
import { LoadingState } from "@/components/loading";
import { formatUtcTimestamp } from "@/lib/time";
import { useKeysetPagination } from "@/lib/use-keyset-pagination";
import { ReachSnapshotDetails } from "@/pages/rice/rice-reach-form";
import { formatRiceScore } from "@/pages/rice/rice-validation";

function RevisionCard({ revision }: { revision: RiceRevision }) {
  return (
    <article data-testid={`revision-${revision.revision}`} aria-label={`Revision ${revision.revision}`}>
      <Card>
        <div className="card-header flex-wrap gap-2">
          <h3 className="mono-label">Revision {revision.revision}</h3>
          <Badge variant={revision.status === "finalized" ? "neutral" : "info"}>{revision.status}</Badge>
        </div>
        <div className="card-body space-y-4">
          <dl className="grid gap-3 text-sm md:grid-cols-2 lg:grid-cols-3">
            <div><dt className="mono-label">Change kind</dt><dd>{revision.changeKind}</dd></div>
            <div>
              <dt className="mono-label">Created at (UTC)</dt>
              <dd><time dateTime={revision.createdAt}>{formatUtcTimestamp(revision.createdAt)}</time></dd>
            </div>
            <div><dt className="mono-label">Impact</dt><dd>{revision.impact ?? "Not set"}</dd></div>
            <div><dt className="mono-label">Confidence</dt><dd>{revision.confidence === undefined ? "Not set" : `${revision.confidence}%`}</dd></div>
            <div><dt className="mono-label">Effort (person-months)</dt><dd>{revision.effort ?? "Not set"}</dd></div>
            <div><dt className="mono-label">Server score</dt><dd>{formatRiceScore(revision.score)}</dd></div>
          </dl>
          <div>
            <h4 className="mono-label">Title</h4>
            <p className="break-all">{revision.title}</p>
          </div>
          <div>
            <h4 className="mono-label">Description</h4>
            <p className="whitespace-pre-wrap break-words">{revision.description || "No description"}</p>
          </div>
          {revision.reach && (
            <div className="space-y-3">
              <h4 className="mono-label">Immutable Reach snapshot</h4>
              <ReachSnapshotDetails snapshot={revision.reach} />
            </div>
          )}
        </div>
      </Card>
    </article>
  );
}

export function RiceRevisionHistory({
  tenant,
  proposal,
  platform,
}: {
  tenant: string;
  proposal: RiceProposal;
  platform: boolean;
}) {
  const pagination = useKeysetPagination(`${proposal.id}:${proposal.currentRevision}`);
  const after = pagination.cursor === undefined ? undefined : Number(pagination.cursor);
  const validCursor = after === undefined || (Number.isInteger(after) && after >= 0);
  const { data, loading, error, refetch } = useAsyncResource(
    (token) => platform
      ? listPlatformRiceRevisions(token, proposal.id, { after, limit: 50 })
      : listOrganizationRiceRevisions(token, tenant, proposal.id, { after, limit: 50 }),
    [tenant, proposal.id, proposal.currentRevision, platform, after],
    { enabled: validCursor },
  );
  const items = !loading && !error && validCursor ? data?.items ?? [] : [];

  return (
    <section aria-label="Immutable revision history" className="space-y-4">
      <div>
        <h2 className="mono-label">Immutable revision history</h2>
        <p className="text-sm u-muted">
          Every accepted create, edit, Reach refresh, score update, and finalization is a full immutable snapshot.
          No actor identity or activity timeline is exposed here.
        </p>
      </div>
      {(pagination.error || !validCursor) && (
        <Alert variant="warning" role="alert">
          {pagination.error ?? "Invalid revision cursor."}
          <Button variant="secondary" size="sm" onClick={pagination.reset}>Reset to first page</Button>
        </Alert>
      )}
      {error && (
        <Alert variant="danger" role="alert">
          Failed to load revision history: {error.message}
          <Button variant="secondary" size="sm" onClick={refetch}>Retry</Button>
        </Alert>
      )}
      {loading && validCursor && <LoadingState label="Loading immutable revision history…" rows={4} />}
      {!loading && !error && validCursor && data && items.length === 0 && (
        <EmptyState title="No revisions" body="No immutable history was returned for this proposal." />
      )}
      <div className="space-y-4">
        {items.map((revision) => <RevisionCard key={revision.revision} revision={revision} />)}
      </div>
      <KeysetPaginationControls
        pagination={pagination}
        nextCursor={!loading && !error && validCursor && !pagination.error ? data?.nextCursor ?? null : null}
      />
    </section>
  );
}
