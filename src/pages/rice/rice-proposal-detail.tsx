import * as React from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Badge, Button, Card, EmptyState, Input, Textarea } from "7k-design-system/react";

import { ApiError } from "@/api/client";
import {
  finalizeOrganizationRiceProposal,
  finalizePlatformRiceProposal,
  getOrganizationRiceProposal,
  getPlatformRiceProposal,
  patchOrganizationRiceProposal,
  patchPlatformRiceProposal,
  refreshOrganizationRiceReach,
  refreshPlatformRiceReach,
  updateOrganizationRiceScores,
  updatePlatformRiceScores,
  type PatchRiceProposalInput,
  type RiceProposal,
} from "@/api/rice";
import { useAsyncResource } from "@/api/hooks";
import { useAuth } from "@/auth/auth-context";
import { analyticsPermissionsFor } from "@/auth/analytics-permissions";
import { usePermissions } from "@/auth/permissions-context";
import { RequireAnalytics } from "@/auth/require-analytics";
import { useConfirm } from "@/components/confirm";
import { LoadingState } from "@/components/loading";
import { PageHeader } from "@/components/page-header";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";
import { RiceReachForm } from "@/pages/rice/rice-reach-form";
import { RiceRevisionHistory } from "@/pages/rice/rice-revision-history";
import { RiceScoresForm } from "@/pages/rice/rice-scores-form";
import { classifyRiceError, formatRiceScore, validateRiceMetadata, type RiceFieldErrors } from "@/pages/rice/rice-validation";

type MutationName = "metadata" | "reach" | "scores" | "finalize" | "review";

function terminalProposalError(cause: unknown): ApiError | null {
  return cause instanceof ApiError && (cause.status === 403 || cause.status === 404) ? cause : null;
}

function MetadataForm({
  proposal,
  canDraft,
  pending,
  busy,
  preserveDraft,
  conflictPending,
  onSave,
}: {
  proposal: RiceProposal;
  canDraft: boolean;
  pending: boolean;
  busy: boolean;
  preserveDraft: boolean;
  conflictPending: boolean;
  onSave: (input: PatchRiceProposalInput) => void;
}) {
  const [draft, setDraft] = React.useState<{
    revision: number;
    title: string;
    description: string;
  } | null>(null);
  if (!preserveDraft && draft && draft.revision !== proposal.currentRevision) setDraft(null);
  const values = draft ?? {
    revision: proposal.currentRevision,
    title: proposal.head.title,
    description: proposal.head.description,
  };
  const [errors, setErrors] = React.useState<RiceFieldErrors>({});
  const titleRef = React.useRef<HTMLInputElement>(null);
  const descriptionRef = React.useRef<HTMLTextAreaElement>(null);
  const finalized = proposal.status === "finalized";
  const disabled = busy || !canDraft || finalized;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (disabled || conflictPending) return;
    const validation = validateRiceMetadata(values.title, values.description);
    setErrors(validation);
    if (validation.title) {
      titleRef.current?.focus();
      return;
    }
    if (validation.description) {
      descriptionRef.current?.focus();
      return;
    }
    onSave({
      title: values.title,
      description: values.description,
      expectedRevision: proposal.currentRevision,
    });
  };

  return (
    <Card>
      <section aria-label="Proposal metadata">
        <div className="card-header"><h2 className="mono-label">Proposal metadata</h2></div>
        <div className="card-body">
          <form onSubmit={submit} noValidate className="space-y-4">
            <Input
              ref={titleRef}
              id="proposal-title"
              label="Proposal title"
              value={values.title}
              disabled={disabled}
              onChange={(title) => {
                setDraft({ ...values, title, revision: proposal.currentRevision });
                setErrors((current) => ({ ...current, title: undefined }));
              }}
              required
              aria-invalid={errors.title ? true : undefined}
              aria-describedby={errors.title ? "proposal-title-error" : undefined}
            />
            {errors.title && <p id="proposal-title-error" role="alert" className="text-sm u-danger">{errors.title}</p>}
            <div className="space-y-1.5">
              <label className="form-label" htmlFor="proposal-description">Proposal description</label>
              <Textarea
                ref={descriptionRef}
                id="proposal-description"
                value={values.description}
                disabled={disabled}
                onChange={(event) => {
                  setDraft({ ...values, description: event.target.value, revision: proposal.currentRevision });
                  setErrors((current) => ({ ...current, description: undefined }));
                }}
                rows={4}
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={errors.description ? "proposal-description-error" : undefined}
              />
            </div>
            {errors.description && <p id="proposal-description-error" role="alert" className="text-sm u-danger">{errors.description}</p>}
            {canDraft && !finalized && (
              <Button type="submit" variant="secondary" disabled={busy || conflictPending}>
                {pending ? "Saving…" : "Save metadata"}
              </Button>
            )}
            {!canDraft && <p className="text-sm u-muted">RICE draft permission is required to edit metadata.</p>}
            {finalized && <p className="text-sm u-muted">Finalized metadata is immutable.</p>}
            {conflictPending && <p className="text-sm u-muted">Review the latest revision before retrying.</p>}
          </form>
        </div>
      </section>
    </Card>
  );
}

function ProposalDetail({ id, platform }: { id: string; platform: boolean }) {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const permissions = usePermissions();
  const analytics = analyticsPermissionsFor(permissions, tenant);
  const canDraft = platform || analytics.draft === true;
  const canManage = platform || analytics.manage === true;
  const { data, loading, error, refetch } = useAsyncResource(
    (authToken) => platform
      ? getPlatformRiceProposal(authToken, id)
      : getOrganizationRiceProposal(authToken, tenant, id),
    [tenant, id, platform],
  );
  const [current, setCurrent] = React.useState<RiceProposal | null>(null);
  const [pendingAction, setPendingAction] = React.useState<MutationName | null>(null);
  const pendingRef = React.useRef(false);
  const [mutationError, setMutationError] = React.useState<unknown>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [conflict, setConflict] = React.useState<{ message: string; reviewed: boolean } | null>(null);
  const [latestReview, setLatestReview] = React.useState<RiceProposal | null>(null);
  const [finalizedConflict, setFinalizedConflict] = React.useState(false);
  const [confirm, confirmDialog] = useConfirm();
  const terminalError = terminalProposalError(error) ?? terminalProposalError(mutationError);
  const proposal = terminalError ? null : current ?? (loading ? null : data);

  const runMutation = async (name: MutationName, mutate: () => Promise<RiceProposal>) => {
    if (pendingRef.current || !proposal) return;
    pendingRef.current = true;
    setPendingAction(name);
    setMutationError(null);
    setSuccess(null);
    try {
      const updated = await mutate();
      setCurrent(updated);
      setConflict(null);
      setLatestReview(null);
      setFinalizedConflict(false);
      setSuccess(`Proposal updated; revision ${updated.currentRevision} recorded.`);
    } catch (cause) {
      setMutationError(cause);
      const kind = classifyRiceError(cause);
      if (kind === "revision_conflict") {
        setConflict({
          message: cause instanceof Error ? cause.message : "Revision conflict",
          reviewed: false,
        });
      }
      if (kind === "finalized") setFinalizedConflict(true);
    } finally {
      pendingRef.current = false;
      setPendingAction(null);
    }
  };

  const reviewLatest = async () => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPendingAction("review");
    setMutationError(null);
    try {
      const latest = platform
        ? await getPlatformRiceProposal(token, id)
        : await getOrganizationRiceProposal(token, tenant, id);
      setCurrent(latest);
      setLatestReview(latest);
      setFinalizedConflict(false);
      setConflict((currentConflict) => ({
        message: currentConflict?.message ?? "Latest server state loaded.",
        reviewed: true,
      }));
    } catch (cause) {
      setMutationError(cause);
    } finally {
      pendingRef.current = false;
      setPendingAction(null);
    }
  };

  const reload = () => {
    setCurrent(null);
    setMutationError(null);
    setConflict(null);
    setLatestReview(null);
    setFinalizedConflict(false);
    setSuccess(null);
    refetch();
  };

  const finalize = async () => {
    if (!proposal) return;
    const accepted = await confirm({
      title: "Finalize proposal?",
      body: "Finalization permanently locks the current Reach snapshot and manual scores. Corrections require a new proposal; there is no reopen or delete action.",
      confirmLabel: "Finalize permanently",
    });
    if (!accepted) return;
    await runMutation("finalize", () => platform
      ? finalizePlatformRiceProposal(token, proposal.id, proposal.currentRevision)
      : finalizeOrganizationRiceProposal(token, tenant, proposal.id, proposal.currentRevision));
  };

  if (!proposal) {
    if (loading) return <LoadingState label="Loading RICE proposal…" rows={5} />;
    if (terminalError?.status === 404) {
      return (
        <EmptyState
          title="RICE proposal not found"
          body={terminalError.message}
          action={<Link to={platform ? "/platform/rice-proposals" : tenantLink(tenant, "rice-proposals")} className="btn btn-secondary">Back to RICE proposals</Link>}
        />
      );
    }
    const failure = terminalError ?? error;
    if (failure) {
      return (
        <Alert variant={failure instanceof ApiError && failure.status === 403 ? "warning" : "danger"} role="alert">
          Failed to load RICE proposal: {failure.message}
          <Button variant="secondary" size="sm" onClick={reload}>Retry</Button>
        </Alert>
      );
    }
    return <EmptyState title="RICE proposal unavailable" body="No proposal response is available." />;
  }

  const conflictPending = conflict !== null && !conflict.reviewed;
  const immutable = proposal.status === "finalized" || finalizedConflict;
  const errorMessage = mutationError instanceof Error ? mutationError.message : null;
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={platform ? "Instance / RICE / Proposal" : "Govern / RICE / Proposal"}
        title={proposal.title}
        lede={`Owner scope: ${proposal.ownerScope}. Current revision ${proposal.currentRevision}. All accepted changes create immutable history.`}
        stackActionsOnMobile
        actions={
          <>
            <Badge role="presentation" variant="neutral">{proposal.ownerScope}</Badge>
            <Badge role="presentation" variant={proposal.status === "finalized" ? "neutral" : "info"}>{proposal.status}</Badge>
            <Button variant="secondary" onClick={reload} disabled={pendingAction !== null}>Reload proposal</Button>
          </>
        }
      />

      {proposal.status === "finalized" && (
        <Alert variant="neutral" role="note">
          Finalized proposals are immutable. Review the full history or create a new proposal for corrections; there is no reopen or delete action.
        </Alert>
      )}
      {success && <p role="status" className="text-sm u-fg">{success}</p>}
      {error && (
        <Alert variant="warning" role="alert">
          The latest background reload failed: {error.message}. The currently displayed revision is preserved.
        </Alert>
      )}
      {errorMessage && (
        <Alert variant={classifyRiceError(mutationError) === "forbidden" ? "warning" : "danger"} role="alert">
          <p>{errorMessage}</p>
          {(classifyRiceError(mutationError) === "reach_unavailable" || classifyRiceError(mutationError) === "incomplete") && (
            <p>No new revision was created; the current proposal and last-good Reach snapshot are unchanged.</p>
          )}
        </Alert>
      )}
      {conflict && (
        <Alert variant={conflict.reviewed ? "info" : "warning"} role={conflict.reviewed ? "status" : "alert"}>
          <div className="space-y-3">
            <p>
              {conflict.reviewed
                ? `Latest revision ${proposal.currentRevision} is loaded. Your local edits are preserved; review the server values before explicitly retrying.`
                : `Revision conflict: ${conflict.message}. No automatic retry was made and your local edits are preserved.`}
            </p>
            {!conflict.reviewed && (
              <Button variant="secondary" size="sm" onClick={reviewLatest} disabled={pendingAction !== null}>
                {pendingAction === "review" ? "Loading latest…" : "Review latest revision"}
              </Button>
            )}
          </div>
        </Alert>
      )}
      {latestReview && (
        <Card>
          <section role="region" aria-label="Latest server revision">
            <div className="card-header"><h2 className="mono-label">Latest server revision</h2></div>
            <div className="card-body space-y-3">
              <dl className="grid gap-3 md:grid-cols-3">
                <div><dt className="mono-label">Revision</dt><dd>{latestReview.currentRevision}</dd></div>
                <div><dt className="mono-label">Status</dt><dd>{latestReview.status}</dd></div>
                <div><dt className="mono-label">Server score</dt><dd>{formatRiceScore(latestReview.head.score)}</dd></div>
                <div><dt className="mono-label">Impact</dt><dd>{latestReview.head.impact ?? "Not set"}</dd></div>
                <div><dt className="mono-label">Confidence</dt><dd>{latestReview.head.confidence ?? "Not set"}</dd></div>
                <div><dt className="mono-label">Effort</dt><dd>{latestReview.head.effort ?? "Not set"}</dd></div>
              </dl>
              <div><h3 className="mono-label">Title</h3><p>{latestReview.head.title}</p></div>
              <div><h3 className="mono-label">Description</h3><p>{latestReview.head.description}</p></div>
            </div>
          </section>
        </Card>
      )}

      <MetadataForm
        proposal={proposal}
        canDraft={canDraft && !finalizedConflict}
        pending={pendingAction === "metadata"}
        busy={pendingAction !== null}
        preserveDraft={conflict !== null}
        conflictPending={conflictPending}
        onSave={(input) => void runMutation("metadata", () => platform
          ? patchPlatformRiceProposal(token, proposal.id, input)
          : patchOrganizationRiceProposal(token, tenant, proposal.id, input))}
      />
      <RiceReachForm
        tenant={tenant}
        proposal={proposal}
        platform={platform}
        canDraft={canDraft && !finalizedConflict}
        pending={pendingAction === "reach"}
        busy={pendingAction !== null}
        preserveDraft={conflict !== null}
        conflictPending={conflictPending}
        onRefresh={(input) => void runMutation("reach", () => platform
          ? refreshPlatformRiceReach(token, proposal.id, input)
          : refreshOrganizationRiceReach(token, tenant, proposal.id, input))}
      />
      <RiceScoresForm
        proposal={proposal}
        canManage={canManage && !finalizedConflict}
        pending={pendingAction === "scores" || pendingAction === "finalize"}
        busy={pendingAction !== null}
        preserveDraft={conflict !== null}
        conflictPending={conflictPending}
        onSave={(input) => void runMutation("scores", () => platform
          ? updatePlatformRiceScores(token, proposal.id, input)
          : updateOrganizationRiceScores(token, tenant, proposal.id, input))}
        onFinalize={() => void finalize()}
      />
      <RiceRevisionHistory tenant={tenant} proposal={proposal} platform={platform} />
      {confirmDialog}
      {immutable && proposal.status !== "finalized" && (
        <Alert variant="neutral" role="note">The server reports this proposal as finalized and immutable. Review the latest state.</Alert>
      )}
    </div>
  );
}

export function OrganizationRiceProposalDetailPage() {
  const { tenant } = useTenant();
  const { proposalId } = useParams<{ proposalId: string }>();
  return (
    <RequireAnalytics tenant={tenant}>
      {proposalId
        ? <ProposalDetail key={`organization:${tenant}:${proposalId}`} id={proposalId} platform={false} />
        : <EmptyState title="Invalid proposal" body="A proposal ID is required." />}
    </RequireAnalytics>
  );
}

export function PlatformRiceProposalDetailPage() {
  const { tenant } = useTenant();
  const { proposalId } = useParams<{ proposalId: string }>();
  return (
    <RequireAnalytics tenant={tenant} platform>
      {proposalId
        ? <ProposalDetail key={`platform:${proposalId}`} id={proposalId} platform />
        : <EmptyState title="Invalid proposal" body="A proposal ID is required." />}
    </RequireAnalytics>
  );
}
