import {
  ClusterTabBlueprint,
  InstanceActionBlueprint,
  createExtension,
  UI_HOST_API_V1,
  UI_PLUGIN_SDK_RANGE,
  type InariExtension,
} from "@7k-inari/ui-plugin-sdk";

import type { components } from "@/api/__generated__/schema";
import type { UiExtensionRemoteViewModel } from "@/api/extensions";
import { ArgoCdHealthTab } from "@/mocks/fixtures/argocd-health-tab";

// The inari-ext-argocd reference extension (§5.8 "first-party eats the same
// dogfood"). Used by MSW handlers and component tests: the registry loads its
// remote module through this fixture instead of fetching remoteEntry.js.

export const argocdSyncRunCalls: string[] = [];

export const argocdExtension: InariExtension = createExtension({
  manifest: {
    name: "inari-ext-argocd",
    version: "0.1.0",
    kind: "ui",
    title: "ArgoCD",
    description: "ArgoCD health tab and sync/refresh actions.",
  },
  slots: [
    ClusterTabBlueprint({
      name: "argocd-health",
      title: "ArgoCD",
      component: ArgoCdHealthTab,
    }),
    InstanceActionBlueprint({
      name: "argocd-sync",
      label: "Sync (ArgoCD)",
      run: (instance) => {
        argocdSyncRunCalls.push(instance.id);
      },
    }),
    InstanceActionBlueprint({
      name: "argocd-refresh",
      label: "Refresh (ArgoCD)",
      run: () => {},
    }),
  ],
});

export const contractRemote: UiExtensionRemoteViewModel = {
  name: "contract-fixture",
  version: "0.1.0",
  title: "Contract fixture",
  remoteEntryUrl: "http://127.0.0.1:8080/remoteEntry.js",
  contracts: { ui: { hostApi: UI_HOST_API_V1, sdk: UI_PLUGIN_SDK_RANGE } },
  slots: [
    { kind: "nav-item", name: "contract-nav" },
    { kind: "catalog-card", name: "contract-card" },
    { kind: "cluster-tab", name: "contract-tab" },
    { kind: "instance-action", name: "contract-action" },
    { kind: "form-widget", name: "contract-picker" },
    { kind: "page", name: "contract-page" },
  ],
  enabled: true,
};

export type ServerExtension = components["schemas"]["Extension"];

export const argocdRemote: UiExtensionRemoteViewModel = {
  name: "inari-ext-argocd",
  version: "0.1.0",
  title: "ArgoCD",
  description: "ArgoCD health tab and sync/refresh actions.",
  remoteEntryUrl: "/extensions/inari-ext-argocd/remoteEntry.js",
  contracts: { ui: { hostApi: UI_HOST_API_V1, sdk: UI_PLUGIN_SDK_RANGE } },
  slots: [
    { kind: "cluster-tab", name: "argocd-health" },
    { kind: "instance-action", name: "argocd-sync" },
    { kind: "instance-action", name: "argocd-refresh" },
  ],
  enabled: true,
};

// Raw registry record, mirroring the huma wire contract (state, not healthy) —
// the client maps ready → healthy.
export const argocdBackendExtension: ServerExtension = {
  id: "ext-argocd",
  name: "inari-ext-argocd",
  version: "0.1.0",
  kind: "backend",
  endpoint: "https://argocd-extension.extensions.svc:8443",
  checksum: "sha256:9f2c1d4b",
  state: "ready",
  createdAt: "2026-01-15T10:00:00Z",
  updatedAt: "2026-01-15T10:00:00Z",
};
