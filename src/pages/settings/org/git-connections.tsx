import * as React from "react";
import { useConfirm } from "@/components/confirm";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FolderGit2, GitBranch, GitFork } from "lucide-react";

import { ApiError } from "@/api/client";
import {
  deleteGitConnection,
  getGitConnectionAuthorizeUrl,
  listGitConnections,
  type GitConnectionViewModel,
  type GitProviderViewModel,
} from "@/api/git-connections";
import { useAsyncResource } from "@/api/hooks";
import { useAuth } from "@/auth/auth-context";
import { Badge } from "7k-design-system/react";
import { Button } from "7k-design-system/react";
import { Card } from "7k-design-system/react";
import { formatRelative } from "@/lib/time";
import { PageHeader } from "@/components/page-header";
import { useTenant } from "@/tenant/tenant-context";
import { LoadingState } from "@/components/loading";

const PROVIDER_META: Record<
  string,
  { label: string; Icon: typeof FolderGit2 }
> = {
  github: { label: "GitHub", Icon: GitBranch },
  gitlab: { label: "GitLab", Icon: GitFork },
  forgejo: { label: "Forgejo", Icon: FolderGit2 },
};

function providerMeta(id: string): { label: string; Icon: typeof FolderGit2 } {
  return PROVIDER_META[id] ?? { label: id, Icon: FolderGit2 };
}

function callbackErrorMessage(provider: string | null, code: string | null): string {
  const { label } = providerMeta(provider ?? "");
  const target = provider ? ` to ${label}` : "";
  if (code === "access_denied") {
    return `Authorization${target} was denied. No connection was created.`;
  }
  return `Failed to connect${target}${code ? ` (${code})` : ""}.`;
}

function ProviderRow({
  provider,
  connection,
  onConnect,
  onDisconnect,
}: {
  provider: GitProviderViewModel;
  connection: GitConnectionViewModel | null;
  onConnect: (provider: GitProviderViewModel) => void;
  onDisconnect: (connection: GitConnectionViewModel) => void;
}) {
  const { label, Icon } = providerMeta(provider.id);
  return (
    <tr className="border-t hover:u-raised/30">
      <td className="px-4 py-2">
        <span className="inline-flex items-center gap-2 font-medium">
          <Icon className="h-4 w-4" aria-hidden />
          {label}
          {!provider.enabled && <Badge variant="neutral">not available</Badge>}
        </span>
      </td>
      <td className="px-4 py-2">
        {connection ? (
          connection.login
        ) : (
          <span className="text-xs u-muted">—</span>
        )}
      </td>
      <td className="px-4 py-2">
        {connection && connection.scopes.length > 0 ? (
          <span className="inline-flex flex-wrap gap-1">
            {connection.scopes.map((scope) => (
              <Badge key={scope} variant="neutral">
                {scope}
              </Badge>
            ))}
          </span>
        ) : (
          <span className="text-xs u-muted">—</span>
        )}
      </td>
      <td className="px-4 py-2 font-mono text-xs">
        {connection?.apiBase ?? provider.apiBase ?? "—"}
      </td>
      <td className="px-4 py-2 text-xs u-muted">
        {connection ? formatRelative(connection.createdAt) : "—"}
      </td>
      <td className="px-4 py-2 text-xs u-muted">
        {connection
          ? connection.lastUsedAt
            ? formatRelative(connection.lastUsedAt)
            : "never"
          : "—"}
      </td>
      <td className="px-4 py-2">
        {connection ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDisconnect(connection)}
          >
            Disconnect
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            disabled={!provider.enabled}
            onClick={() => onConnect(provider)}
          >
            Connect
          </Button>
        )}
      </td>
    </tr>
  );
}

export function GitConnectionsPage() {
  const { tenant } = useTenant();
  return <GitConnectionsPageContent key={tenant} />;
}

function GitConnectionsPageContent() {
  const [confirm, confirmDialog] = useConfirm();
  const { tenant } = useTenant();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    data,
    loading,
    error,
    refetch,
  } = useAsyncResource((t) => listGitConnections(t, tenant), [tenant]);

  // OAuth returns through a full-page redirect, so initialize the one-time
  // banner from the callback URL. It remains visible after the query is
  // stripped, while a refresh of the clean URL does not recreate it.
  const [notice, setNotice] = React.useState<string | null>(() => {
    const connected = searchParams.get("connected");
    return connected ? `${providerMeta(connected).label} connected.` : null;
  });
  const [actionError, setActionError] = React.useState<string | null>(() => {
    const code = searchParams.get("error");
    return code ? callbackErrorMessage(searchParams.get("provider"), code) : null;
  });

  // Callback return states from the server-driven OAuth round-trip: the
  // server redirects back here with ?connected=<provider> on success or
  // ?provider=<id>&error=<code> on failure/denial. Strip the params after
  // mapping them to a banner so refreshes don't re-show stale state.
  React.useEffect(() => {
    const connected = searchParams.get("connected");
    const code = searchParams.get("error");
    if (!connected && !code) return;
    refetch();
    navigate(".", { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const fail = (err: unknown, fallback: string) =>
    setActionError(err instanceof ApiError ? err.message : fallback);

  const connect = async (provider: GitProviderViewModel) => {
    setNotice(null);
    setActionError(null);
    try {
      const url = await getGitConnectionAuthorizeUrl(token, tenant, provider.id);
      window.location.assign(url);
    } catch (err) {
      fail(err, `Failed to start ${providerMeta(provider.id).label} connect`);
    }
  };

  const disconnect = async (connection: GitConnectionViewModel) => {
    const { label } = providerMeta(connection.provider);
    if (
      !(await confirm({
        title: "Disconnect git connection",
        body: `Disconnect ${label} (${connection.login})?`,
        confirmLabel: "Disconnect",
      }))
    )
      return;
    setNotice(null);
    setActionError(null);
    try {
      await deleteGitConnection(token, tenant, connection.provider);
      setNotice(`${label} disconnected.`);
      refetch();
    } catch (err) {
      fail(err, `Failed to disconnect ${label}`);
    }
  };

  const providers = data?.providers ?? [];
  const connections = data?.connections ?? [];
  const byProvider = new Map(connections.map((c) => [c.provider, c]));

  return (
    <div className="space-y-4">
      {confirmDialog}
      <PageHeader
        breadcrumb="Govern / Settings / Org / Git Connections"
        title="Git connections"
        lede="Your personal Git provider accounts for this organization. Credentials are stored server-side — tokens are never shown here."
      />

      {error && (
        <Card>
          <div className="card-body">
            Failed to load git connections: {error.message}
          </div>
        </Card>
      )}

      {!error && loading && !data && (
        <LoadingState label="Loading git connections…" />
      )}

      {notice && (
        <Card>
          <div className="card-body">{notice}</div>
        </Card>
      )}

      {actionError && (
        <Card>
          <div className="card-body">
            {actionError}
          </div>
        </Card>
      )}

      {!error && !loading && data && providers.length === 0 && (
        <Card>
          <div className="card-body">
            No Git providers are configured for this organization.
          </div>
        </Card>
      )}

      {!loading && providers.length > 0 && (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="u-raised/50 text-left text-xs u-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Provider</th>
                <th className="px-4 py-2 font-medium">Connected login</th>
                <th className="px-4 py-2 font-medium">Scopes</th>
                <th className="px-4 py-2 font-medium">API base</th>
                <th className="px-4 py-2 font-medium">Created</th>
                <th className="px-4 py-2 font-medium">Last used</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {providers.map((provider) => (
                <ProviderRow
                  key={provider.id}
                  provider={provider}
                  connection={byProvider.get(provider.id) ?? null}
                  onConnect={connect}
                  onDisconnect={disconnect}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
