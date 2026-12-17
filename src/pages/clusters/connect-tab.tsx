import * as React from "react";
import { Link } from "react-router-dom";

import { downloadKubeconfig, getAccessInfo, type KubeconfigMode } from "@/api/clusters";
import { ApiError } from "@/api/client";
import { useAsyncResource } from "@/api/hooks";
import { useAuth } from "@/auth/auth-context";
import type { ClusterDetail } from "@/api/types";
import { Alert, Badge, Button, Card, Input } from "7k-design-system/react";
import { CopyButton } from "@/pages/cloud-accounts/copy-button";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";
import { LoadingState } from "@/components/loading";

interface InstallCommand {
  label: string;
  command: string;
}

interface Prerequisite {
  tool: string;
  name: string;
  primary: InstallCommand;
  alternatives: InstallCommand[];
}

const PREREQS: Prerequisite[] = [
  {
    tool: "inari-cli",
    name: "Inari CLI",
    primary: { label: "Homebrew (macOS/Linux)", command: "brew install 7k-inari/tap/inari" },
    alternatives: [
      { label: "Go", command: "go install github.com/7K-Inari/inari-cli@latest" },
      {
        label: "Scoop (Windows)",
        command: "scoop bucket add inari https://github.com/7K-Inari/scoop-bucket && scoop install inari",
      },
      {
        label: "Prebuilt binaries",
        command: "https://github.com/7K-Inari/inari-cli/releases",
      },
    ],
  },
  {
    tool: "kubelogin",
    name: "kubelogin",
    primary: { label: "kubectl krew", command: "kubectl krew install oidc-login" },
    alternatives: [
      { label: "Homebrew (macOS/Linux)", command: "brew install int128/kubelogin/kubelogin" },
      {
        label: "Prebuilt binaries",
        command: "https://github.com/int128/kubelogin/releases",
      },
    ],
  },
];

function CommandRow({ label, command }: { label?: string; command: string }) {
  return (
    <div className="connect-command">
      {label && <span className="connect-command-label">{label}</span>}
      <div className="connect-command-line">
        <code>{command}</code>
        <CopyButton value={command} label="Copy" />
      </div>
    </div>
  );
}

export function ConnectTab({ cluster }: { cluster: ClusterDetail }) {
  const { token } = useAuth();
  const { tenant } = useTenant();
  const {
    data: accessInfo,
    loading,
    error,
  } = useAsyncResource((t) => getAccessInfo(t, cluster.id, tenant), [cluster.id, tenant]);

  const [modeChoice, setModeChoice] = React.useState<KubeconfigMode | null>(null);
  const [server, setServer] = React.useState("");
  const [downloading, setDownloading] = React.useState(false);
  const [downloadError, setDownloadError] = React.useState<string | null>(null);

  if (error) {
    return (
      <Alert variant="danger">
        Failed to load connection info: {error.message}
      </Alert>
    );
  }
  if (loading && !accessInfo) {
    return <LoadingState label="Loading connection info…" />;
  }
  if (!accessInfo) return null;

  const kubectlEnabled = accessInfo.kubectlAccessEnabled;
  const tunnelAvailable = accessInfo.tunnelAvailable;
  // Default: gateway when the tunnel is live, direct otherwise.
  const mode: KubeconfigMode = modeChoice ?? (tunnelAvailable ? "gateway" : "direct");

  const connectCommand =
    mode === "direct" && server.trim()
      ? `inari cluster connect ${cluster.id} --server ${server.trim()}`
      : `inari cluster connect ${cluster.id}`;

  const download = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadKubeconfig(
        token,
        cluster.id,
        { mode, server: mode === "direct" && server.trim() ? server.trim() : undefined },
        tenant,
      );
    } catch (err) {
      setDownloadError(
        err instanceof ApiError ? err.message : "Failed to download kubeconfig",
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="stack connect-tab">
      {!kubectlEnabled && (
        <Alert variant="warning">
          kubectl access is disabled by an administrator. Re-enable it in Settings before
          connecting or downloading a kubeconfig.
        </Alert>
      )}

      <Card className="connect-status-card">
        <div className="card-header connect-status-header">
          <div>
            <h2 className="mono-label">Connection status</h2>
            <p className="card-lede">
              {tunnelAvailable ? "Gateway tunnel available" : "Gateway tunnel unavailable"}
            </p>
          </div>
          <Badge variant={tunnelAvailable ? "success" : "neutral"}>
            {tunnelAvailable ? "Available" : "Direct only"}
          </Badge>
        </div>
        <div className="card-body connect-status-body">
          {accessInfo.proxyUrl && tunnelAvailable && (
            <code className="connect-status-endpoint">{accessInfo.proxyUrl}</code>
          )}
          {!tunnelAvailable && (
            <p className="text-sm u-muted">
              {accessInfo.tunnelUnavailableReason ?? "The tunnel agent is not connected."}{" "}
              Direct mode still works if the API server is reachable from your machine.
            </p>
          )}
        </div>
      </Card>

      <div className="connect-layout">
        <Card>
          <div className="card-header">
            <h2 className="mono-label">Connect to {cluster.name}</h2>
            <p className="card-lede">Choose a method, then connect.</p>
          </div>
          <div className="card-body connect-workflow">
            <section className="connect-step" aria-labelledby="connect-method-label">
              <h3 id="connect-method-label" className="mono-label">1 · Connection method</h3>
              <div className="connect-mode-actions" role="group" aria-label="Connection method">
                <Button
                  variant={mode === "gateway" ? "accent" : "secondary"}
                  disabled={!tunnelAvailable}
                  onClick={() => setModeChoice("gateway")}
                  {...{ "aria-pressed": mode === "gateway" }}
                >
                  Gateway (recommended)
                </Button>
                <Button
                  variant={mode === "direct" ? "accent" : "secondary"}
                  onClick={() => setModeChoice("direct")}
                  {...{ "aria-pressed": mode === "direct" }}
                >
                  Direct API server
                </Button>
              </div>
              <p className="connect-mode-hint">
                {mode === "gateway"
                  ? "Gateway works without inbound access."
                  : "Use a reachable API server with OIDC configured."}
              </p>
              {mode === "direct" && (
                <Input
                  id="direct-server-url"
                  label="API server URL"
                  value={server}
                  onChange={(value) => setServer(value)}
                  placeholder="https://api.my-cluster.example.com"
                />
              )}
            </section>

            <section className="connect-step" aria-labelledby="connect-command-label">
              <h3 id="connect-command-label" className="mono-label">2 · Run the command</h3>
              <CommandRow command={connectCommand} />
            </section>

            <section className="connect-step connect-download-step" aria-labelledby="connect-file-label">
              <h3 id="connect-file-label" className="mono-label">3 · Or use a file</h3>
              {downloadError && <Alert variant="danger">{downloadError}</Alert>}
              <div className="connect-download-row">
                <Button
                  variant="secondary"
                  onClick={download}
                  disabled={downloading || !kubectlEnabled}
                >
                  {downloading ? "Downloading…" : "Download kubeconfig"}
                </Button>
                <p className="text-sm u-muted">
                  {kubectlEnabled
                    ? "Secret-free and ready to use."
                    : "Unavailable while kubectl access is disabled."}
                </p>
              </div>
            </section>
          </div>
        </Card>

        <Card>
          <div className="card-header">
            <h2 className="mono-label">Before you start</h2>
            <p className="card-lede">Two local tools are required.</p>
          </div>
          <div className="card-body connect-prerequisites">
            {PREREQS.map((prerequisite) => (
              <section key={prerequisite.tool} className="connect-tool" aria-label={prerequisite.name}>
                <h3>{prerequisite.name}</h3>
                <CommandRow command={prerequisite.primary.command} />
              </section>
            ))}

            <CommandRow label="After installing the CLI" command="inari login" />

            <details className="connect-install-options">
              <summary>Other install options</summary>
              <div className="connect-install-options-content">
                {PREREQS.map((prerequisite) => (
                  <section key={prerequisite.tool} aria-label={`${prerequisite.name} install options`}>
                    <h3>{prerequisite.name}</h3>
                    <div className="stack">
                      {prerequisite.alternatives.map((alternative) => (
                        <CommandRow
                          key={alternative.command}
                          label={alternative.label}
                          command={alternative.command}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </details>

            <div className="connect-access-link">
              <span className="mono-label">Kubectl access</span>
              <Link to={`${tenantLink(tenant, `clusters/${cluster.id}`)}?tab=settings#kubectl-access`}>
                Manage in Settings →
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
