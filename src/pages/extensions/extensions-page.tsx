import * as React from "react";
import { UI_HOST_API_V1, UI_PLUGIN_SDK_RANGE } from "@7k-inari/ui-plugin-sdk";
import { ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";

import {
  addUiExtension,
  listBackendExtensions,
  removeUiExtension,
  rotateExtensionIdentity,
  type BackendExtensionViewModel,
  type ExtensionCredentials,
} from "@/api/extensions";
import { useAsyncResource } from "@/api/hooks";
import { useAuth } from "@/auth/auth-context";
import { Badge, Button, Card, Input, Modal } from "7k-design-system/react";
import { ApiError } from "@/api/client";
import { Dropdown } from "@/components/dropdown";
import { checkRemoteEntryHealth } from "@/ext/load-extension";
import { useExtensions, type ExtensionLoadState } from "@/ext/registry";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";
import { LoadingState } from "@/components/loading";
import { PageHeader } from "@/components/page-header";

const STATE_VARIANT: Record<ExtensionLoadState, "neutral" | "success" | "danger"> = {
  loading: "neutral",
  ready: "success",
  failed: "danger",
  incompatible: "danger",
};

const STATE_LABEL: Record<ExtensionLoadState, string> = {
  loading: "Loading",
  ready: "Loaded",
  failed: "Failed",
  incompatible: "Incompatible",
};

function backendState(extension: BackendExtensionViewModel): {
  label: string;
  variant: "success" | "danger" | "neutral";
} {
  if (extension.state === "ready") return { label: "Running", variant: "success" };
  if (extension.state === "degraded") return { label: "degraded", variant: "danger" };
  return { label: extension.state, variant: "neutral" };
}

function ExtensionRowMenu({ label, actionLabel, onAction }: {
  label: string;
  actionLabel: string;
  onAction: () => Promise<void>;
}) {
  return (
    <Dropdown
      label={label}
      align="end"
      trigger={<Button variant="ghost" size="sm">⋯</Button>}
    >
      {(close) => (
        <button
          type="button"
          className="menu-item"
          role="menuitem"
          onClick={() => {
            close();
            void onAction();
          }}
        >
          {actionLabel}
        </button>
      )}
    </Dropdown>
  );
}

function AddRemoteForm({
  onAdded,
  onCancel,
  onSubmittingChange,
  nameInputRef,
}: {
  onAdded: () => void;
  onCancel: () => void;
  onSubmittingChange: (submitting: boolean) => void;
  nameInputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const { token } = useAuth();
  const { tenant } = useTenant();
  const [name, setName] = React.useState("");
  const [remoteEntryUrl, setRemoteEntryUrl] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  return (
    <form
      className="stack extension-install-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setSubmitting(true);
        onSubmittingChange(true);
        setError(null);
        setNotice(null);
        try {
          // Registration-time health check: reject remoteEntry URLs that are
          // definitively unreachable so stale registrations never get stored.
          // OCI references (not fetchable as remoteEntry.js) and
          // CORS-restricted cross-origin URLs can't be observed — warn and
          // let the server decide instead of hard-failing. Everything else
          // (absolute http(s), root-relative, and bare relative paths, all of
          // which resolveRemoteEntryUrl fetches) is preflighted.
          if (!/^oci:\/\//i.test(remoteEntryUrl)) {
            const health = await checkRemoteEntryHealth(remoteEntryUrl);
            if (health.status === "unhealthy") {
              setError(`${health.error.message} — registration rejected`);
              return;
            }
            if (health.status === "unverifiable") {
              console.warn(`[inari] ${health.reason}`);
              setNotice(
                "remoteEntry reachability could not be verified (CORS-restricted); registering anyway.",
              );
            }
          }
          await addUiExtension(token, tenant, {
            name,
            remoteEntryUrl,
            contracts: {
              ui: { hostApi: UI_HOST_API_V1, sdk: UI_PLUGIN_SDK_RANGE },
            },
          });
          setNotice(null);
          setName("");
          setRemoteEntryUrl("");
          onAdded();
        } catch (err) {
          setError(
            err instanceof ApiError ? err.message : "Failed to add extension remote",
          );
        } finally {
          setSubmitting(false);
          onSubmittingChange(false);
        }
      }}
    >
      <div>
        <label className="form-label" htmlFor="ext-name">Name</label>
        <Input
          ref={nameInputRef}
          id="ext-name"
          value={name}
          onChange={(v) => setName(v)}
          placeholder="inari-ext-argocd"
          required
        />
      </div>
      <div>
        <label className="form-label" htmlFor="ext-entry">remoteEntry URL / OCI reference</label>
        <Input
          id="ext-entry"
          value={remoteEntryUrl}
          onChange={(v) => setRemoteEntryUrl(v)}
          placeholder="/extensions/inari-ext-argocd/remoteEntry.js"
          required
        />
      </div>
      {error && (
        <p className="w-full text-sm u-danger" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="w-full text-sm u-muted" role="status">
          {notice}
        </p>
      )}
      <div className="extension-install-actions">
        <Button variant="ghost" onClick={onCancel} disabled={submitting}>Cancel</Button>
        <Button type="submit" variant="accent" disabled={submitting}>
          {submitting ? "Adding…" : "Add remote"}
        </Button>
      </div>
    </form>
  );
}

export function ExtensionsPage() {
  const { token } = useAuth();
  const { tenant } = useTenant();
  const { entries, loading, registryError, reload } = useExtensions();
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [installOpen, setInstallOpen] = React.useState(false);
  const [installSubmitting, setInstallSubmitting] = React.useState(false);
  const nameInputRef = React.useRef<HTMLInputElement>(null);

  const backend = useAsyncResource(
    (t) => listBackendExtensions(t, tenant),
    [tenant],
  );
  const [rotateError, setRotateError] = React.useState<{
    tenant: string;
    message: string;
  } | null>(null);
  const [rotated, setRotated] = React.useState<{
    tenant: string;
    name: string;
    credentials: ExtensionCredentials;
  } | null>(null);
  // Discard one-time credentials on every transition, including away/back.
  if (rotateError && rotateError.tenant !== tenant) setRotateError(null);
  if (rotated && rotated.tenant !== tenant) setRotated(null);
  const currentRotateError = rotateError?.tenant === tenant ? rotateError.message : null;
  const currentRotated = rotated?.tenant === tenant ? rotated : null;

  // Refresh the registry when the management page is opened after client-side
  // navigation; the shell otherwise keeps the previous route's cached list.
  React.useEffect(() => {
    reload();
  }, [reload]);

  React.useEffect(() => {
    if (installOpen) nameInputRef.current?.focus();
  }, [installOpen]);

  const closeInstall = () => {
    if (!installSubmitting) setInstallOpen(false);
  };

  return (
    <div className="space-y-6 extensions-page">
      <PageHeader
        breadcrumb={
          <Link
            to={tenantLink(tenant, "overview")}
            className="breadcrumb-back"
            aria-label="Back to overview"
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Govern / Extensions</span>
          </Link>
        }
        title="Extensions"
        stackActionsOnMobile
        actions={
          <Button variant="glow-accent" onClick={() => setInstallOpen(true)}>
            Install extension
          </Button>
        }
      />

      <div className="extensions-grid">
        <Card className="extension-card">
          <div className="card-header">
            <h2 className="mono-label">UI extensions</h2>
          </div>
          <div className="card-body extension-card-body">
            {loading && entries.length === 0 ? (
              <LoadingState label="Loading UI extensions…" />
            ) : registryError ? (
              <div className="stack" role="alert">
                <p className="text-sm u-danger">
                  Failed to load UI extensions: {registryError}
                </p>
                <div>
                  <Button variant="ghost" size="sm" onClick={reload}>Retry</Button>
                </div>
              </div>
            ) : entries.length === 0 ? (
              <p className="text-sm u-muted">No UI extensions installed.</p>
            ) : (
              <ul className="extension-list">
                {entries.map((entry) => (
                  <li key={entry.remote.name} className="extension-row">
                    <div className="extension-row-content">
                      <span className="extension-name">{entry.remote.name}</span>
                      <div className="extension-slots">
                        {entry.remote.slots.map((slot) => (
                          <Badge key={`${slot.kind}/${slot.name}`} variant="neutral">
                            {slot.kind}
                          </Badge>
                        ))}
                      </div>
                      <Badge variant={STATE_VARIANT[entry.state]}>
                        {STATE_LABEL[entry.state]}
                      </Badge>
                      {entry.errorStatus !== undefined && (
                        <Badge variant="neutral">HTTP {entry.errorStatus}</Badge>
                      )}
                      {entry.compatibility && (
                        <p className="extension-details text-xs u-danger">
                          Required: {entry.compatibility.required.hostApis.join(", ")}; SDK {entry.compatibility.required.sdkRange}
                        </p>
                      )}
                      {entry.error && (
                        <p className="extension-details text-xs u-danger">{entry.error}</p>
                      )}
                    </div>
                    <ExtensionRowMenu
                      label={`UI extension actions for ${entry.remote.name}`}
                      actionLabel="Remove"
                      onAction={async () => {
                        setActionError(null);
                        try {
                          await removeUiExtension(token, tenant, entry.remote.name);
                          reload();
                        } catch (err) {
                          setActionError(
                            err instanceof ApiError
                              ? err.message
                              : "Failed to remove extension",
                          );
                        }
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
            {actionError && (
              <p className="text-sm u-danger" role="alert">
                {actionError}
              </p>
            )}
          </div>
        </Card>

        <Card className="extension-card">
          <div className="card-header">
            <h2 className="mono-label">Backend extensions</h2>
          </div>
          <div className="card-body extension-card-body">
            {backend.loading && !backend.data ? (
              <LoadingState label="Loading backend extensions…" />
            ) : (backend.data ?? []).length === 0 ? (
              <p className="text-sm u-muted">No backend extensions installed.</p>
            ) : (
              <ul className="extension-list">
                {(backend.data ?? []).map((extension) => {
                  const state = backendState(extension);
                  return (
                    <li key={extension.id} className="extension-row">
                      <div className="extension-row-content">
                        <span className="extension-name">{extension.name}</span>
                        <Badge variant={state.variant}>{state.label}</Badge>
                        <span className="extension-version">{extension.version}</span>
                        {extension.degradedReason && (
                          <Badge variant="neutral">{extension.degradedReason}</Badge>
                        )}
                        {extension.degradedDetail && (
                          <p className="extension-details text-xs u-danger">
                            {extension.degradedDetail}
                          </p>
                        )}
                      </div>
                      <ExtensionRowMenu
                        label={`Backend extension actions for ${extension.name}`}
                        actionLabel="Rotate identity"
                        onAction={async () => {
                          setRotateError(null);
                          setRotated(null);
                          try {
                            const credentials = await rotateExtensionIdentity(
                              token,
                              tenant,
                              extension.id,
                            );
                            setRotated({ tenant, name: extension.name, credentials });
                          } catch (err) {
                            setRotateError({
                              tenant,
                              message: err instanceof ApiError
                                ? err.message
                                : "Failed to rotate extension identity",
                            });
                          }
                        }}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
            {currentRotateError && (
              <p className="mt-3 text-sm u-danger" role="alert">
                {currentRotateError}
              </p>
            )}
            {currentRotated && (
              <div
                className="rounded-md border u-border u-raised/40 p-3 text-sm"
                role="status"
              >
                <p className="font-medium">
                  New identity secret for {currentRotated.name} — shown once, store it now:
                </p>
                <p className="mt-1 font-mono text-xs">
                  clientId: {currentRotated.credentials.clientId}
                </p>
                <p className="font-mono text-xs">
                  secret: {currentRotated.credentials.secret}
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <Modal
        open={installOpen}
        onClose={closeInstall}
        aria-label="Install extension"
      >
        <div className="decision-modal">
          <div>
            <h2 className="mono-label">Install UI extension</h2>
            <p className="text-sm u-muted">
              Register a Module Federation remote or OCI reference for this tenant.
            </p>
          </div>
          <AddRemoteForm
            onAdded={() => {
              reload();
              setInstallOpen(false);
            }}
            onCancel={closeInstall}
            onSubmittingChange={setInstallSubmitting}
            nameInputRef={nameInputRef}
          />
        </div>
      </Modal>
    </div>
  );
}
