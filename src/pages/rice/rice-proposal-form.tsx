import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert, Button, FormGroup, Input, Select, Textarea } from "7k-design-system/react";

import {
  createOrganizationRiceProposal,
  createPlatformRiceProposal,
  type CreateRiceProposalInput,
  type RicePopulation,
  type RiceProposal,
  type RiceWindow,
} from "@/api/rice";
import { useAuth } from "@/auth/auth-context";
import { RequireAnalytics } from "@/auth/require-analytics";
import { PageHeader } from "@/components/page-header";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";
import { classifyRiceError, validateRiceMetadata, type RiceFieldErrors } from "@/pages/rice/rice-validation";

export function RiceProposalForm({
  tenant,
  platform = false,
  onCreated,
}: {
  tenant: string;
  platform?: boolean;
  onCreated?: (proposal: RiceProposal) => void;
}) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [population, setPopulation] = React.useState<RicePopulation>("active_users");
  const [window, setWindow] = React.useState<RiceWindow>("24h");
  const [errors, setErrors] = React.useState<RiceFieldErrors>({});
  const [actionError, setActionError] = React.useState<unknown>(null);
  const [pending, setPending] = React.useState(false);
  const pendingRef = React.useRef(false);
  const titleRef = React.useRef<HTMLInputElement>(null);
  const descriptionRef = React.useRef<HTMLTextAreaElement>(null);
  const activeRef = React.useRef(true);
  React.useEffect(() => {
    activeRef.current = true;
    return () => { activeRef.current = false; };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pendingRef.current) return;
    const validation = validateRiceMetadata(title, description);
    setErrors(validation);
    setActionError(null);
    if (validation.title) {
      titleRef.current?.focus();
      return;
    }
    if (validation.description) {
      descriptionRef.current?.focus();
      return;
    }

    const input: CreateRiceProposalInput = { title, description, population, window };
    pendingRef.current = true;
    setPending(true);
    try {
      const created = platform
        ? await createPlatformRiceProposal(token, input)
        : await createOrganizationRiceProposal(token, tenant, input);
      if (!activeRef.current) return;
      if (onCreated) {
        onCreated(created);
      } else {
        navigate(platform
          ? `/platform/rice-proposals/${encodeURIComponent(created.id)}`
          : tenantLink(tenant, `rice-proposals/${encodeURIComponent(created.id)}`));
      }
    } catch (error) {
      if (activeRef.current) setActionError(error);
    } finally {
      pendingRef.current = false;
      if (activeRef.current) setPending(false);
    }
  };

  const errorMessage = actionError instanceof Error
    ? classifyRiceError(actionError) === "reach_unavailable"
      ? `Reach is unavailable because its aggregate is stale or incomplete. ${actionError.message}`
      : actionError.message
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={platform ? "Instance / RICE / New" : "Govern / RICE / New"}
        title={platform ? "New instance RICE proposal" : "New RICE proposal"}
        lede="Create a draft with a typed Reach population and exact rolling UTC window. Reach is evaluated and snapshotted by the server."
        actions={
          <Link to={platform ? "/platform/rice-proposals" : tenantLink(tenant, "rice-proposals")} className="btn btn-secondary">
            Cancel
          </Link>
        }
      />
      <form onSubmit={submit} noValidate className="max-w-2xl space-y-4" aria-label="Create RICE proposal">
        <Input
          ref={titleRef}
          id="rice-title"
          label="Title"
          value={title}
          onChange={(value) => { setTitle(value); setErrors((current) => ({ ...current, title: undefined })); }}
          disabled={pending}
          required
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? "rice-title-error" : undefined}
        />
        {errors.title && <p id="rice-title-error" role="alert" className="text-sm u-danger">{errors.title}</p>}
        <FormGroup label="Description" labelFor="rice-description">
          <Textarea
            ref={descriptionRef}
            id="rice-description"
            value={description}
            onChange={(event) => { setDescription(event.target.value); setErrors((current) => ({ ...current, description: undefined })); }}
            disabled={pending}
            rows={5}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? "rice-description-error" : undefined}
          />
        </FormGroup>
        {errors.description && <p id="rice-description-error" role="alert" className="text-sm u-danger">{errors.description}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormGroup label="Reach population" labelFor="rice-population">
            <Select
              id="rice-population"
              value={population}
              onChange={(event) => setPopulation(event.target.value as RicePopulation)}
              disabled={pending}
            >
              <option value="active_users">Active users</option>
              <option value="active_organizations">Active organizations</option>
              <option value="active_clusters">Actively managed clusters</option>
            </Select>
          </FormGroup>
          <FormGroup label="Reach window" labelFor="rice-window">
            <Select
              id="rice-window"
              value={window}
              onChange={(event) => setWindow(event.target.value as RiceWindow)}
              disabled={pending}
            >
              <option value="24h">Rolling 24 hours (UTC)</option>
              <option value="7d">Rolling 7 days (UTC)</option>
              <option value="30d">Rolling 30 days (UTC)</option>
            </Select>
          </FormGroup>
        </div>
        <p className="text-sm u-muted">
          The server stores population, value, exact window bounds, source query/rule versions, aggregate as-of, and evaluation time as an immutable snapshot.
        </p>
        {errorMessage && <Alert variant="danger" role="alert">{errorMessage}</Alert>}
        <div className="wizard-actions">
          <Button type="submit" variant="glow-accent" disabled={pending}>
            {pending ? "Creating…" : "Create proposal"}
          </Button>
        </div>
      </form>
    </div>
  );
}

export function OrganizationRiceProposalCreatePage() {
  const { tenant } = useTenant();
  return (
    <RequireAnalytics tenant={tenant} capability="draft">
      <RiceProposalForm key={`organization:${tenant}`} tenant={tenant} />
    </RequireAnalytics>
  );
}

export function PlatformRiceProposalCreatePage() {
  const { tenant } = useTenant();
  return (
    <RequireAnalytics tenant={tenant} platform>
      <RiceProposalForm tenant={tenant} platform />
    </RequireAnalytics>
  );
}
