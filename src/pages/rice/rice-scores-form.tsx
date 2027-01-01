import * as React from "react";
import { Button, Card, FormGroup, Input, Select } from "7k-design-system/react";

import type { RiceProposal, UpdateRiceScoresInput } from "@/api/rice";
import { formatRiceScore, validateRiceScores, type RiceFieldErrors } from "@/pages/rice/rice-validation";

interface ScoreDraftState {
  revision: number;
  impact: string;
  confidence: string;
  effort: string;
}

export function RiceScoresForm({
  proposal,
  canManage,
  pending,
  busy,
  preserveDraft,
  conflictPending,
  onSave,
  onFinalize,
}: {
  proposal: RiceProposal;
  canManage: boolean;
  pending: boolean;
  busy: boolean;
  preserveDraft: boolean;
  conflictPending: boolean;
  onSave: (input: UpdateRiceScoresInput) => void;
  onFinalize: () => void;
}) {
  const head = proposal.head;
  const [draft, setDraft] = React.useState<ScoreDraftState | null>(null);
  if (!preserveDraft && draft && draft.revision !== proposal.currentRevision) setDraft(null);
  const values = draft ?? {
    revision: proposal.currentRevision,
    impact: head.impact?.toString() ?? "",
    confidence: head.confidence?.toString() ?? "",
    effort: head.effort?.toString() ?? "",
  };
  const [errors, setErrors] = React.useState<RiceFieldErrors>({});
  const impactRef = React.useRef<HTMLSelectElement>(null);
  const confidenceRef = React.useRef<HTMLInputElement>(null);
  const effortRef = React.useRef<HTMLInputElement>(null);
  const finalized = proposal.status === "finalized";
  const disabled = busy || !canManage || finalized;

  const edit = (field: "impact" | "confidence" | "effort", value: string) => {
    setDraft({ ...values, revision: proposal.currentRevision, [field]: value });
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (disabled || conflictPending) return;
    const result = validateRiceScores(values);
    setErrors(result.errors);
    if (!result.value) {
      if (result.errors.impact) impactRef.current?.focus();
      else if (result.errors.confidence) confidenceRef.current?.focus();
      else effortRef.current?.focus();
      return;
    }
    onSave({ ...result.value, expectedRevision: proposal.currentRevision });
  };

  return (
    <Card>
      <section aria-label="Manual RICE scores">
        <div className="card-header"><h2 className="mono-label">Manual scores</h2></div>
        <div className="card-body space-y-4">
          <p className="text-sm u-muted">
            Score = Reach × Impact × (Confidence / 100) ÷ Effort. The server rounds half-up to six decimals;
            the displayed score comes only from the returned revision.
          </p>
          <p className="mono-data">Server score: {formatRiceScore(head.score)}</p>
          <form onSubmit={submit} noValidate className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <FormGroup label="Impact" labelFor="rice-impact">
                <Select
                  ref={impactRef}
                  id="rice-impact"
                  value={values.impact}
                  disabled={disabled}
                  onChange={(event) => edit("impact", event.target.value)}
                  aria-invalid={errors.impact ? true : undefined}
                  aria-describedby={errors.impact ? "rice-impact-error" : undefined}
                >
                  <option value="">Select impact</option>
                  {[0.25, 0.5, 1, 2, 3].map((value) => <option key={value} value={value}>{value}</option>)}
                </Select>
              </FormGroup>
              <Input
                ref={confidenceRef}
                id="rice-confidence"
                label="Confidence"
                type="number"
                min={0}
                max={100}
                step={1}
                value={values.confidence}
                disabled={disabled}
                onChange={(value) => edit("confidence", value)}
                aria-invalid={errors.confidence ? true : undefined}
                aria-describedby={errors.confidence ? "rice-confidence-error" : undefined}
              />
              <Input
                ref={effortRef}
                id="rice-effort"
                label="Effort"
                type="number"
                min={0.01}
                max={1000}
                step={0.01}
                value={values.effort}
                disabled={disabled}
                onChange={(value) => edit("effort", value)}
                aria-invalid={errors.effort ? true : undefined}
                aria-describedby={errors.effort ? "rice-effort-error" : undefined}
              />
            </div>
            <p className="text-xs u-muted">Confidence is an integer percentage. Effort is person-months with at most two decimals.</p>
            {Object.entries(errors).map(([field, message]) => message && (
              <p key={field} id={`rice-${field}-error`} role="alert" className="text-sm u-danger">{message}</p>
            ))}
            <div className="flex flex-wrap gap-2">
              {canManage && !finalized && (
                <>
                  <Button type="submit" variant="secondary" disabled={busy || conflictPending}>
                    {pending ? "Saving…" : "Save scores"}
                  </Button>
                  <Button type="button" variant="accent" disabled={busy || conflictPending} onClick={onFinalize}>
                    Finalize proposal
                  </Button>
                </>
              )}
            </div>
            {!canManage && <p className="text-sm u-muted">RICE finalization permission is required to edit scores or finalize.</p>}
            {finalized && <p className="text-sm u-muted">Finalized manual scores are immutable.</p>}
            {conflictPending && <p className="text-sm u-muted">Review the latest revision before retrying.</p>}
          </form>
        </div>
      </section>
    </Card>
  );
}
