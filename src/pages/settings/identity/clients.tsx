import * as React from "react";
import { useConfirm } from "@/components/confirm";

import { ApiError } from "@/api/client";
import { useAsyncResource } from "@/api/hooks";
import {
  createOidcClient,
  deleteOidcClient,
  listOidcClients,
  rotateClientSecret,
  updateOidcClient,
  type ClientSecret,
  type OidcClient,
  type OidcClientInput,
} from "@/api/identity";
import { useAuth } from "@/auth/auth-context";
import { SchemaForm, type SchemaFormHandle } from "@/components/schema-form/schema-form";
import { Badge } from "7k-design-system/react";
import { Button } from "7k-design-system/react";
import { Card } from "7k-design-system/react";
import { formatRelative } from "@/lib/time";
import {
  CapabilityGate,
  useOrgCapabilities,
} from "@/pages/settings/components/capability-gate";
import { PageHeader } from "@/components/page-header";
import { ClientSecretDialog } from "@/pages/settings/identity/components/client-secret-dialog";
import { useTenant } from "@/tenant/tenant-context";
import { LoadingState } from "@/components/loading";

const CLIENT_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: ["name", "type"],
  properties: {
    name: { type: "string", title: "Name" },
    type: {
      type: "string",
      title: "Type",
      enum: ["service", "public"],
      default: "service",
    },
    redirectUris: {
      type: "array",
      title: "Redirect URIs",
      items: { type: "string" },
      default: [],
    },
    audiences: {
      type: "array",
      title: "Audiences",
      items: { type: "string" },
      default: [],
    },
    scopes: {
      type: "array",
      title: "Scopes",
      items: { type: "string" },
      default: [],
    },
  },
};

function toInput(data: Record<string, unknown>): OidcClientInput {
  return {
    name: String(data.name ?? ""),
    type: data.type === "public" ? "public" : "service",
    redirectUris: Array.isArray(data.redirectUris)
      ? (data.redirectUris as unknown[]).map(String)
      : [],
    audiences: Array.isArray(data.audiences)
      ? (data.audiences as unknown[]).map(String)
      : [],
    scopes: Array.isArray(data.scopes)
      ? (data.scopes as unknown[]).map(String)
      : [],
  };
}

export function OidcClientsPage() {
  const [confirm, confirmDialog] = useConfirm();
  const { tenant } = useTenant();
  const { token } = useAuth();
  const { canWriteSettings } = useOrgCapabilities();
  const {
    data: clients,
    loading,
    error,
    refetch,
  } = useAsyncResource((t) => listOidcClients(t, tenant), [tenant]);

  const [editing, setEditing] = React.useState<OidcClient | "new" | null>(null);
  const [formData, setFormData] = React.useState<Record<string, unknown>>({});
  const [secret, setSecret] = React.useState<ClientSecret | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const formRef = React.useRef<SchemaFormHandle>(null);

  const fail = (err: unknown, fallback: string) =>
    setActionError(err instanceof ApiError ? err.message : fallback);

  const openCreate = () => {
    setFormData({ type: "service", redirectUris: [], audiences: [], scopes: [] });
    setEditing("new");
    setActionError(null);
  };

  const openEdit = (client: OidcClient) => {
    setFormData({
      name: client.name,
      type: client.type,
      redirectUris: client.redirectUris ?? [],
      audiences: client.audiences ?? [],
      scopes: client.scopes ?? [],
    });
    setEditing(client);
    setActionError(null);
  };

  const submit = async () => {
    if (!formRef.current?.validate()) return;
    setActionError(null);
    try {
      if (editing === "new") {
        const res = await createOidcClient(token, tenant, toInput(formData));
        if (res.secret) setSecret(res.secret);
      } else if (editing) {
        await updateOidcClient(token, tenant, editing.clientId, toInput(formData));
      }
      setEditing(null);
      refetch();
    } catch (err) {
      fail(err, "Failed to save client");
    }
  };

  const rotate = async (client: OidcClient) => {
    if (
      !(await confirm({
        title: "Rotate client secret",
        body: `Rotate the secret for client "${client.name}"? The old secret stops working immediately.`,
        confirmLabel: "Rotate",
      }))
    ) {
      return;
    }
    setActionError(null);
    try {
      setSecret(await rotateClientSecret(token, tenant, client.clientId));
    } catch (err) {
      fail(err, "Failed to rotate secret");
    }
  };

  const remove = async (client: OidcClient) => {
    if (
      !(await confirm({
        title: "Disable client",
        body: `Disable client "${client.name}"?`,
        confirmLabel: "Disable",
      }))
    )
      return;
    setActionError(null);
    try {
      await deleteOidcClient(token, tenant, client.clientId);
      refetch();
    } catch (err) {
      fail(err, "Failed to disable client");
    }
  };

  return (
    <div className="space-y-4">
      {confirmDialog}
      <PageHeader
        breadcrumb="Govern / Settings / Identity / OIDC Clients"
        title="OIDC clients"
        lede="Service and public clients for agents, CLI, and CI (Keycloak inari realm)."
        actions={
          <CapabilityGate
            capability="admin"
            fallback={
              <span className="text-xs u-muted">Read-only (org viewer)</span>
            }
          >
            <Button onClick={() => (editing ? setEditing(null) : openCreate())}>
              {editing ? "Cancel" : "New client"}
            </Button>
          </CapabilityGate>
        }
      />

      {error && (
        <Card>
          <div className="card-body">
            Failed to load OIDC clients: {error.message}
          </div>
        </Card>
      )}

      {!error && loading && !clients && (
        <LoadingState label="Loading OIDC clients…" />
      )}

      {actionError && (
        <Card>
          <div className="card-body">{actionError}</div>
        </Card>
      )}

      {secret && <ClientSecretDialog secret={secret} onClose={() => setSecret(null)} />}

      {editing && canWriteSettings && (
        <Card>
          <div className="card-body">
            <SchemaForm
              ref={formRef}
              schema={CLIENT_SCHEMA}
              formData={formData}
              onChange={setFormData}
            />
            <Button onClick={submit}>
              {editing === "new" ? "Create client" : "Save client"}
            </Button>
          </div>
        </Card>
      )}

      {!error && clients && clients.length === 0 && (
        <Card>
          <div className="card-body">
            No OIDC clients yet.
          </div>
        </Card>
      )}

      {clients && clients.length > 0 && (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="u-raised/50 text-left text-xs u-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Type</th>
                <th className="px-4 py-2 font-medium">Audiences</th>
                <th className="px-4 py-2 font-medium">Scopes</th>
                <th className="px-4 py-2 font-medium">Created</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.clientId} className="border-t hover:u-raised/30">
                  <td className="px-4 py-2 font-medium">{client.name}</td>
                  <td className="px-4 py-2">
                    {client.type === "public" ? (
                      <Badge variant="neutral">Public</Badge>
                    ) : (
                      <Badge variant="neutral">Service</Badge>
                    )}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs">
                    {(client.audiences ?? []).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs">
                    {(client.scopes ?? []).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-2 text-xs u-muted">
                    {formatRelative(client.createdAt)}
                  </td>
                  <td className="px-4 py-2">
                    <CapabilityGate capability="admin">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(client)}>
                          Edit
                        </Button>
                        {client.type === "service" && (
                          <Button variant="ghost" size="sm" onClick={() => rotate(client)}>
                            Rotate secret
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={() => remove(client)}>
                          Disable
                        </Button>
                      </div>
                    </CapabilityGate>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
