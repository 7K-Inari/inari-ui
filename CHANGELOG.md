# Changelog

## [3.0.0](https://github.com/7K-Inari/inari-ui/compare/v2.5.0...v3.0.0) (2027-01-01)


### ⚠ BREAKING CHANGES

* **clusters:** helm-only agent install; drop kubectl manifest from register wizard ([#52](https://github.com/7K-Inari/inari-ui/issues/52))

### Features

* **access:** RBAC Phase A access console — unified members/teams/roles UI ([#84](https://github.com/7K-Inari/inari-ui/issues/84)) ([b87554a](https://github.com/7K-Inari/inari-ui/commit/b87554a2d344ecd790315ae4d60c938c8c11c727))
* **access:** role engine UI — role editor, role-entity matrix, permission projection ([#85](https://github.com/7K-Inari/inari-ui/issues/85)) ([68ab578](https://github.com/7K-Inari/inari-ui/commit/68ab57863408ae039b535bc88ccb5d5730555a4e))
* add accessible catalog detail tabs ([1239942](https://github.com/7K-Inari/inari-ui/commit/123994217c143e2668bd6c29344094bd71de174a))
* add addon edit cancel action ([e1695c1](https://github.com/7K-Inari/inari-ui/commit/e1695c1bd9c2c0402e8293555ebb615694dbe6da))
* add all-tenants organization action ([dded20d](https://github.com/7K-Inari/inari-ui/commit/dded20dea8b64ca4d03ec728c925eaf66de8c675))
* add approved resources navigation routes ([1946c97](https://github.com/7K-Inari/inari-ui/commit/1946c97d2019a612752fe8fd611e43bc3fac2262))
* add available-data template filtering ([62fee98](https://github.com/7K-Inari/inari-ui/commit/62fee98989cf2e149cc4e1a7114f83ec3b805866))
* add deployment-time observability UX ([5e52767](https://github.com/7K-Inari/inari-ui/commit/5e52767a9885816d789568458222154fbf017b87))
* add extension install shortcut ([c500e36](https://github.com/7K-Inari/inari-ui/commit/c500e3691792fc4273e18bf165f49f0a26b80cd2))
* add fleet status summary ([c1ff157](https://github.com/7K-Inari/inari-ui/commit/c1ff1570c454856e04d8bea336d1cd73f58f67e2))
* add graceful plan limit notices ([7aedec0](https://github.com/7K-Inari/inari-ui/commit/7aedec00c13777a64a3fefb90bfbb2a15b2f155b))
* add graceful plan limit notices ([f155692](https://github.com/7K-Inari/inari-ui/commit/f155692e33e9a29a5a0a7522418567ce67b5d865))
* add observability plan and companion components ([fb35d2e](https://github.com/7K-Inari/inari-ui/commit/fb35d2e70f62dba18311b4f634cda82ef40337e1))
* add resource-oriented IAM console ([c87016a](https://github.com/7K-Inari/inari-ui/commit/c87016a66f9890f71234c3a2b7161674aba54d05))
* add resource-oriented IAM console ([9ed961b](https://github.com/7K-Inari/inari-ui/commit/9ed961b427b8bd53d6ccb92826f8f43d36341c02))
* add rollout health progress ([6de7722](https://github.com/7K-Inari/inari-ui/commit/6de7722d566837517446f93b77df1c3ee0ecfca8))
* add verification policy and run status UI ([2efdb74](https://github.com/7K-Inari/inari-ui/commit/2efdb74c9cfafa1f1e79a545f448764267535c99))
* adopt shared design system layout contracts ([eba5f21](https://github.com/7K-Inari/inari-ui/commit/eba5f2144782b98a990ba578fa629b1691bff2f4))
* align access navigation ([a833afa](https://github.com/7K-Inari/inari-ui/commit/a833afa93d64ad6eab52b8b591756286a716b597))
* align addon adoption dialog actions ([055b090](https://github.com/7K-Inari/inari-ui/commit/055b0904d12553fbf9a5ca9e8096409000a82cab))
* align approval decision modal with approved design ([f35c336](https://github.com/7K-Inari/inari-ui/commit/f35c3364a03dea48cf1bb551704ee1e19d38d491))
* align audit log presentation ([fb30f49](https://github.com/7K-Inari/inari-ui/commit/fb30f49e1115d01e0ef864232ad9bd6e1d8c97ac))
* align catalog cards and error recovery ([25664b8](https://github.com/7K-Inari/inari-ui/commit/25664b854597268f246a2592df2f19a9597cf836))
* align cloud account status header ([a2d0fea](https://github.com/7K-Inari/inari-ui/commit/a2d0fea3d83627379587e3be67f9735c5db02e85))
* align cluster addons managed view ([a62604b](https://github.com/7K-Inari/inari-ui/commit/a62604b660bf3c704687308ee8d5dc4a05f2274b))
* align cluster status presentation ([702b027](https://github.com/7K-Inari/inari-ui/commit/702b027f42eb6136a41b03160e7f14533d6ef038))
* align deploy wizard actions and resource links ([9dd09df](https://github.com/7K-Inari/inari-ui/commit/9dd09df6c62046f2b9c82d2a1bcdf6fd1bec1381))
* align empty git repository actions ([5df5263](https://github.com/7K-Inari/inari-ui/commit/5df5263d531a95ee93c5faf755bdea8afccf64ee))
* align git repository defaults ([c9cecea](https://github.com/7K-Inari/inari-ui/commit/c9ceceadd0d82c038534896f3c3a62910c5d07cb))
* align git repository retry action ([7e7fd59](https://github.com/7K-Inari/inari-ui/commit/7e7fd59e70627a44f46ef9c467ccef4023d69b4e))
* align gitops template picker ([d7ead14](https://github.com/7K-Inari/inari-ui/commit/d7ead1473d959746066dbbd13d59d0ddf77d94e6))
* align identity settings headers ([ea700de](https://github.com/7K-Inari/inari-ui/commit/ea700deac27492a755d4a7eca75361fa7a0e8946))
* align notification and token headers ([12dd385](https://github.com/7K-Inari/inari-ui/commit/12dd3853642af7d03df2be588bc46839704da79d))
* align observability screens with approved boards ([9d35d9a](https://github.com/7K-Inari/inari-ui/commit/9d35d9a19d0ef0221c5dc897b0f64f28d5117ec9))
* align organization onboarding composition ([084e1d3](https://github.com/7K-Inari/inari-ui/commit/084e1d3e91e51c4ed15b41759b04b47f0ad39040))
* align organization settings headers ([83350c8](https://github.com/7K-Inari/inari-ui/commit/83350c8f9a7287e3180460634d6bbebe5f5cd060))
* align overview composition and resource links ([23e3cfa](https://github.com/7K-Inari/inari-ui/commit/23e3cfa709a8998dbea00090127373571c1227bb))
* align platform header ([3adc28a](https://github.com/7K-Inari/inari-ui/commit/3adc28a7bfe6167108259557a42d2de64c267420))
* align policy settings headers ([03e8b11](https://github.com/7K-Inari/inari-ui/commit/03e8b1146c8602358390f389f8916dc30824d1a5))
* align register wizard with approved design ([1a3eeee](https://github.com/7K-Inari/inari-ui/commit/1a3eeeee48ae36d6966da5121d92224d3e7e1910))
* align repo badges and delete return paths ([6204d22](https://github.com/7K-Inari/inari-ui/commit/6204d221de24753b3102dcd58e64ca553ae828d1))
* align repository deletion dialogs ([a14a530](https://github.com/7K-Inari/inari-ui/commit/a14a530bf73c8cf47245e02cf3ce834bdbe45268))
* align repository drawer actions ([7eeb741](https://github.com/7K-Inari/inari-ui/commit/7eeb741f13f84c0b36fcc9eaebd1527d563efba1))
* align repository registration actions ([38f602d](https://github.com/7K-Inari/inari-ui/commit/38f602dcfff629476903b9702e45e3c9fc8015e2))
* align resource filtering and route links ([841ff86](https://github.com/7K-Inari/inari-ui/commit/841ff86de0ab32214d28a1bb19c148918c535fc5))
* align shell with approved topbar composition ([499ee32](https://github.com/7K-Inari/inari-ui/commit/499ee321c04ade13130251866c637a8338da7be8))
* align tenant zones header ([80cadce](https://github.com/7K-Inari/inari-ui/commit/80cadcec0b21cab06a8f259568e147737018aa34))
* **api:** add caller-scoped listApprovalsInbox for the v1.6.0 aggregate ([265fa8a](https://github.com/7K-Inari/inari-ui/commit/265fa8a72c37af4133585216996f43a3fe4d0742))
* **api:** add createTenant helper and MSW POST /tenants mock ([fc035c5](https://github.com/7K-Inari/inari-ui/commit/fc035c55f3c725d3c58fd4b2662b53c69225ae38))
* **api:** codegen client types from pinned OpenAPI contract; align UI with the real server surface ([124c300](https://github.com/7K-Inari/inari-ui/commit/124c300b78837c08bc02c89dc4580f9851019e1c))
* **api:** codegen client types from pinned OpenAPI contract; align UI with the real server surface ([b932a46](https://github.com/7K-Inari/inari-ui/commit/b932a46225829e9f19384cf56b793059c2be9fd4))
* **api:** M3 client modules and mocks for cloud accounts, rbac, approvals, audit, platform, zones ([e4a1e24](https://github.com/7K-Inari/inari-ui/commit/e4a1e24b2fe31445d615a0f2b69ceabc8f4bcf3a))
* **api:** migrate templates client to canonical scaffold-runs endpoints ([#63](https://github.com/7K-Inari/inari-ui/issues/63)) ([4cd47a8](https://github.com/7K-Inari/inari-ui/commit/4cd47a844cce2613d4e69538da47fb21922579b3))
* **audit:** audit-log viewer pagination + typecheck repair ([#65](https://github.com/7K-Inari/inari-ui/issues/65)) ([62cc607](https://github.com/7K-Inari/inari-ui/commit/62cc60717072b4e6495ce75987202bded429215e))
* **auth:** add realm role helpers for platform-admin checks ([4520915](https://github.com/7K-Inari/inari-ui/commit/4520915fcce9e34c42b53f0ecfbb087d5288380b))
* **auth:** add silent org switching via prompt=none re-auth with interactive fallback ([cb3fb56](https://github.com/7K-Inari/inari-ui/commit/cb3fb56ae18da35b5c79f2d939f74d965e144f50))
* **auth:** drive create-organization visibility from /me/permissions ([38ea9f3](https://github.com/7K-Inari/inari-ui/commit/38ea9f39876f44e4eeca6f220c30c87382939935))
* **auth:** drive create-organization visibility from /me/permissions ([a0f3b59](https://github.com/7K-Inari/inari-ui/commit/a0f3b59992eb5236775b31e0462fedef577b9928))
* **auth:** fall back to interactive login when silent org re-auth fails ([b4caee5](https://github.com/7K-Inari/inari-ui/commit/b4caee5726ae50f79ae9233a09440bbf907de663))
* **auth:** harden organization claim parsing and add hasOrganization helper ([8b25444](https://github.com/7K-Inari/inari-ui/commit/8b25444ad83b51581a5ebd02bce7941f211dd3e7))
* **auth:** multi-organization tenant switching via silent re-authentication ([efaea04](https://github.com/7K-Inari/inari-ui/commit/efaea04066912240fe38160410c0abc537d666ce))
* **catalog:** filter bar with search, facets, sort, and list view ([cb6b078](https://github.com/7K-Inari/inari-ui/commit/cb6b07852881d945208e8df4f448660e4c748032))
* **catalog:** filter bar with search, facets, sort, and list view ([f4f0fb8](https://github.com/7K-Inari/inari-ui/commit/f4f0fb8d14a5afdbff209e7a68ecf6e255a1afc9))
* **chart:** HA guardrails for inari-console (liveness probe, PDB, pod spreading) ([7d5037e](https://github.com/7K-Inari/inari-ui/commit/7d5037e017324f8833081f17373fb634f45dbdcc))
* **chart:** HA guardrails for inari-console (liveness probe, PDB, pod spreading) ([6d53854](https://github.com/7K-Inari/inari-ui/commit/6d53854e72227c9453fa7b606c8a2dbb8ae881f0))
* clarify addon prune confirmation ([d43f8af](https://github.com/7K-Inari/inari-ui/commit/d43f8af87726454c0e03b14de9490529b32af9ff))
* **cloud-accounts:** account list, AWS connect wizard with trust snippet and dry-run validation ([0310f0d](https://github.com/7K-Inari/inari-ui/commit/0310f0dc3b8d219de84e6b4110e6068d68d07402))
* **clusters:** add Connect tab with kubeconfig download ([9fdea53](https://github.com/7K-Inari/inari-ui/commit/9fdea538f25607ea6abd558c8af8b6194ac111ac))
* **clusters:** add Connect tab with kubeconfig download ([72bb759](https://github.com/7K-Inari/inari-ui/commit/72bb759e9bb9a5d1158929d7be90cc149684763e))
* **clusters:** add deleteCluster API and mock DELETE endpoint for pending registrations ([264e821](https://github.com/7K-Inari/inari-ui/commit/264e82158be99f0f2748a5e0be41abe134b0bfd8))
* **clusters:** add resume and cancel actions for pending clusters on detail page ([30e99c6](https://github.com/7K-Inari/inari-ui/commit/30e99c6cf9466cb723b855effe63093a47653bd4))
* **clusters:** add resume and cancel actions for pending registrations in cluster list ([fc1a188](https://github.com/7K-Inari/inari-ui/commit/fc1a188d79637112a048613c0e12b1ae36bedd63))
* **clusters:** allow fetching a fresh install manifest when resuming registration ([aad6e26](https://github.com/7K-Inari/inari-ui/commit/aad6e263a8bb953271f3c530fa40061f7544446f))
* **clusters:** alternative inari-cli/kubelogin install options on Connect tab ([f6e6996](https://github.com/7K-Inari/inari-ui/commit/f6e6996a8cb8e16efb700b137e546eb2257f25ec))
* **clusters:** helm-only agent install; drop kubectl manifest from register wizard ([#52](https://github.com/7K-Inari/inari-ui/issues/52)) ([dd4242c](https://github.com/7K-Inari/inari-ui/commit/dd4242c55a26c0485f3d58bcfa25154326e685fc))
* **clusters:** resume and cancel pending cluster registrations ([ad424cf](https://github.com/7K-Inari/inari-ui/commit/ad424cf173fbd8613fd9468187b683a3cb3e3b55))
* configure four-eyes IAM approvals ([afb248d](https://github.com/7K-Inari/inari-ui/commit/afb248d48273d7c93485e84bcb21a9eca31f2509))
* configure four-eyes IAM approvals ([a872296](https://github.com/7K-Inari/inari-ui/commit/a8722967ba60c0a0dda5cc50d3dbc970c4be4e89))
* consume deploy artifact digest contract ([d59224e](https://github.com/7K-Inari/inari-ui/commit/d59224e6e5699a98fb3b1fb6ccf63e735ddc6794))
* **deploys,clusters:** resource CRUD lifecycle + cluster delete lifecycle ([#83](https://github.com/7K-Inari/inari-ui/issues/83)) ([b632468](https://github.com/7K-Inari/inari-ui/commit/b6324687282c1fcda745c0609ebf1a3f12e916ce))
* **deploys:** surface request-time OPA policy denials with remediation guidance ([2ab4a3a](https://github.com/7K-Inari/inari-ui/commit/2ab4a3a69f76777f16b7a9062a94a6ed8295a119))
* explain discovered addon adoption ([c3a2d9b](https://github.com/7K-Inari/inari-ui/commit/c3a2d9baf91445792dd16a1746ee64a47255572e))
* **extensions:** extensions page with registry management ([d06eb03](https://github.com/7K-Inari/inari-ui/commit/d06eb030ae68007a4c5ba6ef4384f5a478e935be))
* **extensions:** preflight UI contract compatibility ([8808531](https://github.com/7K-Inari/inari-ui/commit/880853106dfa68aadf25ffbeeb5c319988b16b36))
* **extensions:** preflight UI contract compatibility ([72cfe46](https://github.com/7K-Inari/inari-ui/commit/72cfe46031aaca2b4b0bf4a80da4ddcb0729d7f6))
* **ext:** extension SSO session core — adapter, classifier, retry-once, zero-prompt redirect ([7c8398c](https://github.com/7K-Inari/inari-ui/commit/7c8398cb3fb862f61f5b69aeaa373f8249b1343b))
* **ext:** integrate SDK 0.1.7 typed errors and expose runWithSession seam ([2d4e469](https://github.com/7K-Inari/inari-ui/commit/2d4e469794b156d211f3202dc8a085ab3ca51ed1))
* **ext:** module federation host runtime and extension registry ([7d9700f](https://github.com/7K-Inari/inari-ui/commit/7d9700f94b7fd032b9d8f5be0387e0374dc6b91c))
* **ext:** SSO callback route, denial UI, host session seam, tenant/logout cache clearing ([7867b58](https://github.com/7K-Inari/inari-ui/commit/7867b58abff7c68b1b45b481c8db1653faf2b3a3))
* **ext:** wire blueprint slots into shell and pages ([01965fd](https://github.com/7K-Inari/inari-ui/commit/01965fdf2265b21ae76e10b0dbee5ead25511fb5))
* **ext:** zero-prompt SSO bootstrap and re-auth surfacing for oidc-sso-session extensions (W4) ([05b3663](https://github.com/7K-Inari/inari-ui/commit/05b36639a7631099d4680f951ca5d5583aa9b040))
* **feature-flags:** platform + per-cluster kubectl-access toggles (kill-switch v2) ([#116](https://github.com/7K-Inari/inari-ui/issues/116)) ([61f01d8](https://github.com/7K-Inari/inari-ui/commit/61f01d8afc3ebbdddd804562e13edb6503c95b3d))
* finish observability template and mobile parity ([a99703b](https://github.com/7K-Inari/inari-ui/commit/a99703beeac42e3c709dfe69c8977ba549003f3d))
* **fleet:** fleet overview, rollout detail with gates, drift, agent channels ([454d19a](https://github.com/7K-Inari/inari-ui/commit/454d19aa8e1365d2085f8b92a985fd016158b705))
* **governance:** approvals inbox/requested with reasoned decisions and filterable exportable audit log ([c0fbc3c](https://github.com/7K-Inari/inari-ui/commit/c0fbc3c53c312a6ce73d098937db451c80f96889))
* label git repository loading state ([831f226](https://github.com/7K-Inari/inari-ui/commit/831f226f6357651c559a87e58d5d480ea514a9be))
* **m3:** cloud accounts, RBAC matrix, approvals/audit, platform, tenant zones, policy feedback UX ([7327058](https://github.com/7K-Inari/inari-ui/commit/7327058153aff92cc16717dc440b353b60a5837b))
* module federation host, extension slots, templates & fleet UI (M4-W2) ([ea85abc](https://github.com/7K-Inari/inari-ui/commit/ea85abca08666ed78f2bfb0d92ab7886786e3d83))
* move inari-console chart from inari-helm-charts ([#23](https://github.com/7K-Inari/inari-ui/issues/23)) ([25a2409](https://github.com/7K-Inari/inari-ui/commit/25a240942a93e4f19eba0b1e1c3ab002675e5b6d))
* multi-repo GitOps registry UI + cluster addons (Features A+C) ([#141](https://github.com/7K-Inari/inari-ui/issues/141)) ([aa3cac7](https://github.com/7K-Inari/inari-ui/commit/aa3cac7052ca7042e9674a2ffd348b5bac4562a4))
* **nav:** wire M3 routes and RBAC nav entry ([ee670f8](https://github.com/7K-Inari/inari-ui/commit/ee670f8644d565291521a50cd0b630fc2fcca1ad))
* **organizations:** add /create-organization route and platform-admin CTA in tenant switcher ([6324fab](https://github.com/7K-Inari/inari-ui/commit/6324fab22d8ed94f6040f9195c65ab7c6b5722a4))
* **organizations:** add create organization page and platform-admin CTA ([3765467](https://github.com/7K-Inari/inari-ui/commit/3765467667c2b7da84a462517557c5fa99b74aaf))
* **organizations:** add create organization page with slug validation and conflict handling ([20762b4](https://github.com/7K-Inari/inari-ui/commit/20762b499535adc96b8c482e72a47ccbdaaa05a5))
* **overview:** add all-tenants home with org fan-out sections ([911ec98](https://github.com/7K-Inari/inari-ui/commit/911ec98a2695a8d7c732db70be950f94ea6a62fa))
* **overview:** add per-tenant overview page with cluster health and pending approvals cards ([2fe526d](https://github.com/7K-Inari/inari-ui/commit/2fe526dcdf17446a4239bc97f36ad77e1d28cbe7))
* **overview:** add resource health and drift cards to per-tenant overview ([5543500](https://github.com/7K-Inari/inari-ui/commit/5543500a2e2dabe22fbb8de17c44e4d7bfa4fa07))
* **overview:** add resource health and drift cards to per-tenant overview ([3f05f2d](https://github.com/7K-Inari/inari-ui/commit/3f05f2d73df79c96cc16c3a6eac2814be54b378b))
* **overview:** all-tenants home with org fan-out sections ([05552a7](https://github.com/7K-Inari/inari-ui/commit/05552a74c1088dfb52d680d03564bdda3c0bfdbc))
* **overview:** recent activity card, quick-actions gating, inline approve/reject ([84cc16c](https://github.com/7K-Inari/inari-ui/commit/84cc16c715a5ff146d1fdd824f64227f0906f811))
* **overview:** recent activity card, quick-actions gating, inline approve/reject ([31cf439](https://github.com/7K-Inari/inari-ui/commit/31cf4396e9c41f980cf119c646fa0fbc8badef56))
* **overview:** swap all-tenants approvals to the caller-scoped inbox aggregate ([aea46b8](https://github.com/7K-Inari/inari-ui/commit/aea46b877320d82b613166d505ce55b0f65a28df))
* **overview:** swap all-tenants approvals to the caller-scoped inbox aggregate ([3ef19d7](https://github.com/7K-Inari/inari-ui/commit/3ef19d7a62c62f9f71df6549a69976d7f1eae0c4))
* **platform:** platform apps and tenant platform resources page ([934acc8](https://github.com/7K-Inari/inari-ui/commit/934acc8ddf7b1ebdb3566ee234356ae8a5dbad04))
* **rbac:** Keycloak group to tenant ClusterRole mapping matrix ([2d7bf20](https://github.com/7K-Inari/inari-ui/commit/2d7bf20e6254392ecd355386445d511bae7f4755))
* **release:** move the inari-console chart to inari-release-bundle; semver edge releases ([#79](https://github.com/7K-Inari/inari-ui/issues/79)) ([2fc290a](https://github.com/7K-Inari/inari-ui/commit/2fc290a7df492fcf9bba9c585a12058b619ee048))
* rework UI/UX on 7k-design-system ([da2e678](https://github.com/7K-Inari/inari-ui/commit/da2e678ba1e9ce53dd63371c8a0d4c63c5030cb0))
* runtime console configuration via config.js ([ea68b1e](https://github.com/7K-Inari/inari-ui/commit/ea68b1e65177471b79af563c8a7989e5061b87d3))
* runtime console configuration via config.js ([2e57dc3](https://github.com/7K-Inari/inari-ui/commit/2e57dc35f0690eb7c57148c229ecdf6431c37790))
* **secret-stores:** tenant-scoped ESO Secret Stores management page ([#64](https://github.com/7K-Inari/inari-ui/issues/64)) ([ae77eeb](https://github.com/7K-Inari/inari-ui/commit/ae77eeb48263d025a1885d9fec81efaa55536aeb))
* **settings:** add IdP brokering page with write-only secret (M6.W6) ([88de849](https://github.com/7K-Inari/inari-ui/commit/88de849017b6e4872d5d5f6bed3cfb637a105a78))
* **settings:** add org domains page with 409 claim-conflict handling (M6.W6) ([8457c9c](https://github.com/7K-Inari/inari-ui/commit/8457c9c2a41132b2e6da271842235629f8d60b82))
* **settings:** add SAML as second IdP provider for SSO brokering (M6.W8) ([4a8ec8c](https://github.com/7K-Inari/inari-ui/commit/4a8ec8c3573c74d92e4dc08d462537a8faa78821))
* **settings:** add SAML as second IdP provider for SSO brokering (M6.W8) ([8991f69](https://github.com/7K-Inari/inari-ui/commit/8991f69f5daf76e9ffb72aaf9769a19fde9456d5))
* **settings:** ESO secret-stores registry screen ([bec113b](https://github.com/7K-Inari/inari-ui/commit/bec113bd7923c26b433d5c0f2ce573b2169bdfa7))
* **settings:** ESO secret-stores registry screen ([fb8c906](https://github.com/7K-Inari/inari-ui/commit/fb8c906f95f01cb905e9f127e8d282ad34678871))
* **settings:** git connections api adapter + mocks (W5) ([d923114](https://github.com/7K-Inari/inari-ui/commit/d923114ec1a391b7dbb0dc5c91636fb1fd1500b2))
* **settings:** git connections page (W5) ([b4ba7da](https://github.com/7K-Inari/inari-ui/commit/b4ba7da935966bbcbd276b659cf7dd6fef6610f9))
* **settings:** git connections page with connect/disconnect UX (W5) ([07aa05c](https://github.com/7K-Inari/inari-ui/commit/07aa05c6a1f1224fd960aef405fd57cfc1e75ea9))
* **settings:** identity and approvals-config screens ([1c20c13](https://github.com/7K-Inari/inari-ui/commit/1c20c13a7c4444bcf5027bebc8480eecee0a928c))
* **settings:** identity and approvals-config screens ([465419e](https://github.com/7K-Inari/inari-ui/commit/465419e7b02a2eb709f21b2024a8440f4457ae37))
* **settings:** IdP brokering + login-routing domains screens (M6.W6) ([7936286](https://github.com/7K-Inari/inari-ui/commit/79362868c25f6088f227de2a6a29ffb09430c556))
* **settings:** org profile, members, teams, visibility, registration tokens screens ([6ae6341](https://github.com/7K-Inari/inari-ui/commit/6ae6341b723700e516f9ccfa1bd1642a74771479))
* **settings:** org profile, members, teams, visibility, registration tokens screens ([e05e283](https://github.com/7K-Inari/inari-ui/commit/e05e2836342ce52c7772bce1115f3bc69efa67b9))
* **settings:** settings subtree scaffold + policies and git screens ([ba590ad](https://github.com/7K-Inari/inari-ui/commit/ba590ad2409e39c5d97e81d59082d2d1535faf48))
* **settings:** settings subtree scaffold + policies and git screens ([df921e3](https://github.com/7K-Inari/inari-ui/commit/df921e3899c9a2021f442e367113be7f0b0b32c0))
* **settings:** tenant notifications settings page ([#50](https://github.com/7K-Inari/inari-ui/issues/50)) ([2b346b5](https://github.com/7K-Inari/inari-ui/commit/2b346b51206f0186338949c33bddd3efa4b11649))
* show source-qualified catalog identity ([#189](https://github.com/7K-Inari/inari-ui/issues/189)) ([c4d98f6](https://github.com/7K-Inari/inari-ui/commit/c4d98f659f77c3abc11d81a7e85a4b48b8b82a23))
* supported-addons version/values editing + GitOps-backed platform resources view ([#153](https://github.com/7K-Inari/inari-ui/issues/153)) ([170891e](https://github.com/7K-Inari/inari-ui/commit/170891e6a9050e34a4672c62ab8fc09db8b24fbd))
* sync approved Penpot screens and design-system edges ([b55aed2](https://github.com/7K-Inari/inari-ui/commit/b55aed29523f907bfb0f1f9f01672d28ffb9a3c2))
* **templates:** badge template identity scope and surface git fallback UX ([#76](https://github.com/7K-Inari/inari-ui/issues/76)) ([54c41a6](https://github.com/7K-Inari/inari-ui/commit/54c41a6f1e0849a6b8690157d009dd17a1fad9f0))
* **templates:** templates list and scaffolding wizard ([201cc4f](https://github.com/7K-Inari/inari-ui/commit/201cc4f9228a3f1e215da89a8a195d6b898cf5e1))
* **tenant:** switch organizations via silent re-authentication ([3e4cb2c](https://github.com/7K-Inari/inari-ui/commit/3e4cb2c75ba89e5753a32fa718142a3884ed843c))
* transcribe observability review boards ([d7c832d](https://github.com/7K-Inari/inari-ui/commit/d7c832dba94e0f05012e5f61618b160669ee15d7))
* **ui:** add adoption analytics and RICE workflows ([#296](https://github.com/7K-Inari/inari-ui/issues/296)) ([06b38f3](https://github.com/7K-Inari/inari-ui/commit/06b38f3e03814cb64cde140e6e5a74a1fa5049bc))
* **ui:** add verification policy and run status surfaces ([306ecfb](https://github.com/7K-Inari/inari-ui/commit/306ecfb0a00a93d58c2e708a051c6d505795a8a3))
* **ui:** canonicalize approval and visibility settings ([#286](https://github.com/7K-Inari/inari-ui/issues/286)) ([ec90074](https://github.com/7K-Inari/inari-ui/commit/ec90074455d9204687676f8eb8015ef72fc26d9c))
* **ui:** require extension contract declarations ([#285](https://github.com/7K-Inari/inari-ui/issues/285)) ([cd9352d](https://github.com/7K-Inari/inari-ui/commit/cd9352de9fc9b60a02041e0bce343cc7b99dd8e9))
* wire deployment observability wizards ([f4cca44](https://github.com/7K-Inari/inari-ui/commit/f4cca44c3b14973449290fea564b970869a089d0))
* **zones:** tenant zone vend wizard, lifecycle view, approval-gated decommission ([78ab1ad](https://github.com/7K-Inari/inari-ui/commit/78ab1adf216257ad90ace2790c42790da1a52a36))


### Bug Fixes

* align catalog chart action with approved design ([a520c97](https://github.com/7K-Inari/inari-ui/commit/a520c97ac41b2b7241d986fc47a82f3916f36777))
* **api:** send Accept: application/json on all apiFetch calls ([#80](https://github.com/7K-Inari/inari-ui/issues/80)) ([f9f9250](https://github.com/7K-Inari/inari-ui/commit/f9f9250895bf143ec7ad32c54c68b8df23f693aa))
* **api:** sync server 4.1.1 contract ([7dee208](https://github.com/7K-Inari/inari-ui/commit/7dee20867eff9f67d965d48a12260a1687705731))
* **api:** sync server 4.1.1 contract ([d332390](https://github.com/7K-Inari/inari-ui/commit/d332390c7f027b9bd2ea1f3efaaa9f6534fa76e7))
* **auth:** reject empty or whitespace org aliases in parsing and switching ([2330f30](https://github.com/7K-Inari/inari-ui/commit/2330f30ba4f108d637f8d5160796a56e7a2fab6f))
* **auth:** request organization:* scope on login ([#49](https://github.com/7K-Inari/inari-ui/issues/49)) ([5c315fc](https://github.com/7K-Inari/inari-ui/commit/5c315fc436e4a252a2fe7aeac7d44f4da42a6214))
* **build:** use absolute base URL so deep routes load real assets ([f861ccc](https://github.com/7K-Inari/inari-ui/commit/f861ccc4dfb3a58a7a4babe29aad7a74a0a927f2))
* **build:** use absolute base URL so deep routes load real assets ([f58e11b](https://github.com/7K-Inari/inari-ui/commit/f58e11b1396b896e91b337e6661dbd50760c2327))
* **catalog:** show version and channel per item, handle versionless items ([629cff7](https://github.com/7K-Inari/inari-ui/commit/629cff708530ed4139603c9fd9412576b7261e00))
* **catalog:** show version and channel per item, handle versionless items ([2c329ff](https://github.com/7K-Inari/inari-ui/commit/2c329ffed908698babcbeb8baff6e858ff3e745d))
* **chart:** make HA unittest suite compatible with helm-unittest v0.8.2 ([943dc0e](https://github.com/7K-Inari/inari-ui/commit/943dc0e736b54bd7bf4c8d023206b7f33eeb7c6e))
* **ci:** publish chart to repo-scoped GHCR path and make package public ([#26](https://github.com/7K-Inari/inari-ui/issues/26)) ([0fb9925](https://github.com/7K-Inari/inari-ui/commit/0fb992536d1284ecf77cd8b6f1d430ce0d11feb1))
* **ci:** push console bundle with valid OCI image config for Harbor/Trivy ([#185](https://github.com/7K-Inari/inari-ui/issues/185)) ([31a42d7](https://github.com/7K-Inari/inari-ui/commit/31a42d74a52683fef223a861055f5a5e90b06be9))
* **ci:** stop publish race and sync chart extra-files in release PRs ([13ccde5](https://github.com/7K-Inari/inari-ui/commit/13ccde5d00977f635416237e5c4730ae78a89736))
* **ci:** stop publish race and sync chart extra-files in release PRs ([0dbad11](https://github.com/7K-Inari/inari-ui/commit/0dbad116bae1ef634e24967bae45562221c51553))
* **clusters:** prefill mandatory chart values in helm install command ([cdd7110](https://github.com/7K-Inari/inari-ui/commit/cdd71102d1b6dcaadc5b527fb4baa53946b482ee))
* **clusters:** prefill mandatory chart values in helm install command ([72ecadb](https://github.com/7K-Inari/inari-ui/commit/72ecadb38fcbd0264895088d916d6c47bd79f735))
* **clusters:** stop sending description on create — not in the API schema ([22e1fca](https://github.com/7K-Inari/inari-ui/commit/22e1fca25ba65e8ebaefdc86eb996ff7b2773244))
* **clusters:** stop sending description on create — not in the API schema ([4e65c0e](https://github.com/7K-Inari/inari-ui/commit/4e65c0e70103a8148e72e2e4261b9bdfc00abdf1))
* **clusters:** surface error when resuming a registration that no longer exists ([085562d](https://github.com/7K-Inari/inari-ui/commit/085562d84c26d85959fb67261d55ac412c0935d7))
* **console:** eliminate intermittent white screens (asset caching + root error boundary) ([4c03450](https://github.com/7K-Inari/inari-ui/commit/4c034504c536fd0ef9f0d0bb2140a90d02e5209e))
* **console:** MF host shares zod+SDK singletons; catalog template badge; container-name derivation ([#59](https://github.com/7K-Inari/inari-ui/issues/59)) ([d579eb1](https://github.com/7K-Inari/inari-ui/commit/d579eb1d0dab94147ad966a2be1e98265147d7d6))
* **console:** stop white-screening on stale cached index.html after deploys ([101e59c](https://github.com/7K-Inari/inari-ui/commit/101e59cb6cd220dfa533a06d6de8fccc18a99da4))
* enlarge approvals inbox mobile target ([822c951](https://github.com/7K-Inari/inari-ui/commit/822c95197ea66ff3f7925b49799ece9010f24c00))
* enlarge repository row mobile targets ([088ff6d](https://github.com/7K-Inari/inari-ui/commit/088ff6db715d9fa152e643db836c74cf9de07520))
* **ext:** align host sharing and invocation ([#188](https://github.com/7K-Inari/inari-ui/issues/188)) ([415a087](https://github.com/7K-Inari/inari-ui/commit/415a087d97ebc33754eabd1a973110e3c2e76b42))
* **extensions:** entryGlobalName for dashed remote names ([#55](https://github.com/7K-Inari/inari-ui/issues/55)) ([fb706df](https://github.com/7K-Inari/inari-ui/commit/fb706dfd8babdec14d9cdb4e182e34dfd54f6fb0))
* **extensions:** load server-served UI remotes; tenant notifications settings page ([#54](https://github.com/7K-Inari/inari-ui/issues/54)) ([dfb8a5d](https://github.com/7K-Inari/inari-ui/commit/dfb8a5dcea2af3779777208cdf374fa00b48a709))
* **ext:** force re-bootstrap on typed session-expired (drop stale cache) ([49c46dc](https://github.com/7K-Inari/inari-ui/commit/49c46dce93531b55bd172f3c4f8ed8303b7ca53b))
* **ext:** pin stable UI plugin SDK ([#192](https://github.com/7K-Inari/inari-ui/issues/192)) ([f22acc1](https://github.com/7K-Inari/inari-ui/commit/f22acc1e7404083ffcae55027367f5668c341d7a))
* **ext:** surface remoteEntry fetch causes and validate registrations at add time ([#115](https://github.com/7K-Inari/inari-ui/issues/115)) ([7c8b08e](https://github.com/7K-Inari/inari-ui/commit/7c8b08ef5bf6b18b88a96c2fe0d02b08a66612e7))
* **fleet:** wire ClusterSet create/delete UI and stop terminal rollout polling ([994dd66](https://github.com/7K-Inari/inari-ui/commit/994dd66c2220022ef58146cb5c2538939cfc43f8))
* **git-connections:** map the real connection wire shape ([#81](https://github.com/7K-Inari/inari-ui/issues/81)) ([d7ba3ba](https://github.com/7K-Inari/inari-ui/commit/d7ba3ba3968706a8a022d70b5161127300a53a20))
* harden deliver filters and approval decisions ([527fade](https://github.com/7K-Inari/inari-ui/commit/527fade3f7274f4ba16dac73d0530820e3e53fb9))
* improve cloud account detail accessibility ([6bcc297](https://github.com/7K-Inari/inari-ui/commit/6bcc2976b5d43629c60b239a27f40125c6c10481))
* keep repo drawer open beneath delete modal ([92deb7e](https://github.com/7K-Inari/inari-ui/commit/92deb7e01bbbcbed6e8bab8cccb94ba3b731cce8))
* meet approvals control usability checks ([e8aed63](https://github.com/7K-Inari/inari-ui/commit/e8aed633227654e95f8d049b3be746f84771e3bb))
* name rollout health progress ([38cb76c](https://github.com/7K-Inari/inari-ui/commit/38cb76c6028824a55583910fc0350f048ef18a2e))
* **organizations:** reject whitespace-only display names, trim before submit ([df8027d](https://github.com/7K-Inari/inari-ui/commit/df8027dca7c8cda266e79d73b8bc4843677c088d))
* **overview:** hide all-tenants activity card when every org is forbidden ([fe90f54](https://github.com/7K-Inari/inari-ui/commit/fe90f5489316254c07e55c29a11090af8f45a662))
* **overview:** link drift card to fleet drift tab ([20eda44](https://github.com/7K-Inari/inari-ui/commit/20eda4442a4a2f4e693fced25480be27abbad415))
* **overview:** settle org fan-out entries independently ([2f06040](https://github.com/7K-Inari/inari-ui/commit/2f060401c271140e2bce7e63de6ab1c2d7fae4ed))
* pin server 4.3.0 API contract ([3149554](https://github.com/7K-Inari/inari-ui/commit/31495540522e04eb2cec015035f9aadbed73a307))
* pin server 4.3.0 API contract ([892236c](https://github.com/7K-Inari/inari-ui/commit/892236c55cfccdae2666fef495eb796816b01f28))
* preserve literal resource search text ([35271ab](https://github.com/7K-Inari/inari-ui/commit/35271ab9e45ffd6b4f22380d2a394e0ac7e9233a))
* preserve org defaults save errors ([3a06367](https://github.com/7K-Inari/inari-ui/commit/3a06367a5ff936fa2bbc313f0089bdeac2b8fda5))
* refresh merged trusted source contract ([72c6bde](https://github.com/7K-Inari/inari-ui/commit/72c6bdec55283423855ed73434d0b8f75d9e2ceb))
* remove duplicate repo option names ([baefb97](https://github.com/7K-Inari/inari-ui/commit/baefb975207a405aa05590bbe3cb3f69f550ea71))
* reset observability selection on target change ([d4e2f26](https://github.com/7K-Inari/inari-ui/commit/d4e2f26dd13e2f72b825fb2ae4580557fed8fa43))
* review edited existing-instance observability plans ([c0c7dbe](https://github.com/7K-Inari/inari-ui/commit/c0c7dbe283ab1676d9b61916f75c39f3def602fd))
* **schema-form:** contain RJSF ui:widget crashes behind a retrying boundary ([5b01814](https://github.com/7K-Inari/inari-ui/commit/5b0181484500ce4328286167271d5027c90414ea))
* server-driven org capabilities, catalog latest-version selection ([#51](https://github.com/7K-Inari/inari-ui/issues/51)) ([80621eb](https://github.com/7K-Inari/inari-ui/commit/80621ebbf0a36def2d670ab722d8a2f086f95bb1))
* **settings:** align identity-clients + member-invite clients with the server contract ([#78](https://github.com/7K-Inari/inari-ui/issues/78)) ([7e4458d](https://github.com/7K-Inari/inari-ui/commit/7e4458d444966f97ee8e6039bb1f22abcd083943))
* **settings:** hide stale git connections while refetching on tenant switch ([500c8ae](https://github.com/7K-Inari/inari-ui/commit/500c8ae70db986292661a13d8fbf902b200599d5))
* **settings:** QA fixes for expiry display, git form races, and mock id collisions ([68a0b5d](https://github.com/7K-Inari/inari-ui/commit/68a0b5da0b5fad249ccaf76b82c70ebf00ee878e))
* **settings:** scope provider fields to selected type on secret-store save ([129dffa](https://github.com/7K-Inari/inari-ui/commit/129dffa6671b0c0e49dc36b1a92af196ec1bd508))
* **shell:** add root error boundary so render errors degrade gracefully ([bad6828](https://github.com/7K-Inari/inari-ui/commit/bad6828f670b632d191b2d3e9279a09307c2de30))
* show source health and package versions ([a8f6cb7](https://github.com/7K-Inari/inari-ui/commit/a8f6cb7f7fffa2daf344f6fbd13c60ce99516eb3))
* show trusted source health and package versions ([c640977](https://github.com/7K-Inari/inari-ui/commit/c640977a66188eb62af54b5a65846133c9393d8f))
* **tenants:** align create-tenant payload and envelope with tenancy API ([62cc0be](https://github.com/7K-Inari/inari-ui/commit/62cc0bed0e0ddba1f86d082b2256f244d2a748c3))
* **tenants:** align create-tenant payload and envelope with tenancy API ([399b659](https://github.com/7K-Inari/inari-ui/commit/399b659b1a6971fc3414fcb5f5f11fcf00224dae))
* **test:** guarantee localStorage in jsdom test environment ([73d88c1](https://github.com/7K-Inari/inari-ui/commit/73d88c1c72b64781400a7cd4aa1b64683cee686f))
* truncate long tenant context in shell ([c7a1439](https://github.com/7K-Inari/inari-ui/commit/c7a14394bf1305a58db0d14bf743655cc865c0c9))
* **ui:** align operate and govern screens with approved designs ([#268](https://github.com/7K-Inari/inari-ui/issues/268)) ([6241892](https://github.com/7K-Inari/inari-ui/commit/624189209506f6f366176d4f630a7a30f79d6c5c))
* **ui:** align shared panels with approved designs ([#262](https://github.com/7K-Inari/inari-ui/issues/262)) ([4d02869](https://github.com/7K-Inari/inari-ui/commit/4d02869b2eb8fdcf19a6795c132ca9ddeefcc263))
* **ui:** derive spec digest server-side and stabilize run status polling ([6b193c4](https://github.com/7K-Inari/inari-ui/commit/6b193c46374b247d1e36496a990f32030a3bc53a))
* **ui:** enforce current React hook rules ([35caa43](https://github.com/7K-Inari/inari-ui/commit/35caa43fa8512cc16d3e3e7b59debf376cd42889))
* **ui:** enforce current React hook rules ([7ea92db](https://github.com/7K-Inari/inari-ui/commit/7ea92dbda6ba77fc691170a48079916d017fb3af))
* **ui:** preserve identity-scoped UI state ([3694b2c](https://github.com/7K-Inari/inari-ui/commit/3694b2caf1dd8aae00d9494b8200235f06c649d3))
* **ui:** preserve settled loading when disabled ([ae22fb7](https://github.com/7K-Inari/inari-ui/commit/ae22fb7389d9563632f2007c25bc5f3c3635ab70))


### Code Refactoring

* **api:** migrate platform/rbac/idp/me/secrets adapters to generated OpenAPI types ([#66](https://github.com/7K-Inari/inari-ui/issues/66)) ([30ad56f](https://github.com/7K-Inari/inari-ui/commit/30ad56f7f0702a7588f9c0a6aea508fc0d6bdae8))
* **clusters:** export shared clusterHealth state-to-status helper ([601e389](https://github.com/7K-Inari/inari-ui/commit/601e38920778297d2fc9f7f2d4b9651a71121628))
* **extensions:** type wire shapes from generated OpenAPI schema ([#62](https://github.com/7K-Inari/inari-ui/issues/62)) ([c5f2cae](https://github.com/7K-Inari/inari-ui/commit/c5f2cae538a032ea4a2211dc9e746095b24e5ff6))
* stabilize template and route composition ([e6c801d](https://github.com/7K-Inari/inari-ui/commit/e6c801dba6f080c5874f9ea5e4cf8d5d162ea42c))
* **ui:** use canonical REST consumers and generated contracts ([#280](https://github.com/7K-Inari/inari-ui/issues/280)) ([c22443b](https://github.com/7K-Inari/inari-ui/commit/c22443bca65c3a4e166ad547045372412c407d09))

## [2.5.0](https://github.com/7K-Inari/inari-ui/compare/v2.4.1...v2.5.0) (2027-01-01)


### Features

* **ui:** add adoption analytics and RICE workflows ([#296](https://github.com/7K-Inari/inari-ui/issues/296)) ([06b38f3](https://github.com/7K-Inari/inari-ui/commit/06b38f3e03814cb64cde140e6e5a74a1fa5049bc))

## [2.4.1](https://github.com/7K-Inari/inari-ui/compare/v2.4.0...v2.4.1) (2026-12-31)


### Bug Fixes

* pin server 4.3.0 API contract ([3149554](https://github.com/7K-Inari/inari-ui/commit/31495540522e04eb2cec015035f9aadbed73a307))
* pin server 4.3.0 API contract ([892236c](https://github.com/7K-Inari/inari-ui/commit/892236c55cfccdae2666fef495eb796816b01f28))

## [2.4.0](https://github.com/7K-Inari/inari-ui/compare/v2.3.0...v2.4.0) (2026-12-31)


### Features

* add resource-oriented IAM console ([c87016a](https://github.com/7K-Inari/inari-ui/commit/c87016a66f9890f71234c3a2b7161674aba54d05))
* add resource-oriented IAM console ([9ed961b](https://github.com/7K-Inari/inari-ui/commit/9ed961b427b8bd53d6ccb92826f8f43d36341c02))
* configure four-eyes IAM approvals ([afb248d](https://github.com/7K-Inari/inari-ui/commit/afb248d48273d7c93485e84bcb21a9eca31f2509))
* configure four-eyes IAM approvals ([a872296](https://github.com/7K-Inari/inari-ui/commit/a8722967ba60c0a0dda5cc50d3dbc970c4be4e89))


### Bug Fixes

* meet approvals control usability checks ([e8aed63](https://github.com/7K-Inari/inari-ui/commit/e8aed633227654e95f8d049b3be746f84771e3bb))

## [2.3.0](https://github.com/7K-Inari/inari-ui/compare/v2.2.2...v2.3.0) (2026-12-24)


### Features

* **ui:** canonicalize approval and visibility settings ([#286](https://github.com/7K-Inari/inari-ui/issues/286)) ([ec90074](https://github.com/7K-Inari/inari-ui/commit/ec90074455d9204687676f8eb8015ef72fc26d9c))
* **ui:** require extension contract declarations ([#285](https://github.com/7K-Inari/inari-ui/issues/285)) ([cd9352d](https://github.com/7K-Inari/inari-ui/commit/cd9352de9fc9b60a02041e0bce343cc7b99dd8e9))


### Bug Fixes

* **ui:** enforce current React hook rules ([35caa43](https://github.com/7K-Inari/inari-ui/commit/35caa43fa8512cc16d3e3e7b59debf376cd42889))
* **ui:** enforce current React hook rules ([7ea92db](https://github.com/7K-Inari/inari-ui/commit/7ea92dbda6ba77fc691170a48079916d017fb3af))
* **ui:** preserve identity-scoped UI state ([3694b2c](https://github.com/7K-Inari/inari-ui/commit/3694b2caf1dd8aae00d9494b8200235f06c649d3))
* **ui:** preserve settled loading when disabled ([ae22fb7](https://github.com/7K-Inari/inari-ui/commit/ae22fb7389d9563632f2007c25bc5f3c3635ab70))


### Code Refactoring

* **ui:** use canonical REST consumers and generated contracts ([#280](https://github.com/7K-Inari/inari-ui/issues/280)) ([c22443b](https://github.com/7K-Inari/inari-ui/commit/c22443bca65c3a4e166ad547045372412c407d09))

## [2.2.2](https://github.com/7K-Inari/inari-ui/compare/v2.2.1...v2.2.2) (2026-12-17)


### Bug Fixes

* **ui:** align operate and govern screens with approved designs ([#268](https://github.com/7K-Inari/inari-ui/issues/268)) ([6241892](https://github.com/7K-Inari/inari-ui/commit/624189209506f6f366176d4f630a7a30f79d6c5c))

## [2.2.1](https://github.com/7K-Inari/inari-ui/compare/v2.2.0...v2.2.1) (2026-12-17)


### Bug Fixes

* **ui:** align shared panels with approved designs ([#262](https://github.com/7K-Inari/inari-ui/issues/262)) ([4d02869](https://github.com/7K-Inari/inari-ui/commit/4d02869b2eb8fdcf19a6795c132ca9ddeefcc263))

## [2.2.0](https://github.com/7K-Inari/inari-ui/compare/v2.1.1...v2.2.0) (2026-12-08)


### Features

* add accessible catalog detail tabs ([1239942](https://github.com/7K-Inari/inari-ui/commit/123994217c143e2668bd6c29344094bd71de174a))
* add addon edit cancel action ([e1695c1](https://github.com/7K-Inari/inari-ui/commit/e1695c1bd9c2c0402e8293555ebb615694dbe6da))
* add all-tenants organization action ([dded20d](https://github.com/7K-Inari/inari-ui/commit/dded20dea8b64ca4d03ec728c925eaf66de8c675))
* add approved resources navigation routes ([1946c97](https://github.com/7K-Inari/inari-ui/commit/1946c97d2019a612752fe8fd611e43bc3fac2262))
* add available-data template filtering ([62fee98](https://github.com/7K-Inari/inari-ui/commit/62fee98989cf2e149cc4e1a7114f83ec3b805866))
* add deployment-time observability UX ([5e52767](https://github.com/7K-Inari/inari-ui/commit/5e52767a9885816d789568458222154fbf017b87))
* add extension install shortcut ([c500e36](https://github.com/7K-Inari/inari-ui/commit/c500e3691792fc4273e18bf165f49f0a26b80cd2))
* add fleet status summary ([c1ff157](https://github.com/7K-Inari/inari-ui/commit/c1ff1570c454856e04d8bea336d1cd73f58f67e2))
* add graceful plan limit notices ([7aedec0](https://github.com/7K-Inari/inari-ui/commit/7aedec00c13777a64a3fefb90bfbb2a15b2f155b))
* add graceful plan limit notices ([f155692](https://github.com/7K-Inari/inari-ui/commit/f155692e33e9a29a5a0a7522418567ce67b5d865))
* add observability plan and companion components ([fb35d2e](https://github.com/7K-Inari/inari-ui/commit/fb35d2e70f62dba18311b4f634cda82ef40337e1))
* add rollout health progress ([6de7722](https://github.com/7K-Inari/inari-ui/commit/6de7722d566837517446f93b77df1c3ee0ecfca8))
* add verification policy and run status UI ([2efdb74](https://github.com/7K-Inari/inari-ui/commit/2efdb74c9cfafa1f1e79a545f448764267535c99))
* adopt shared design system layout contracts ([eba5f21](https://github.com/7K-Inari/inari-ui/commit/eba5f2144782b98a990ba578fa629b1691bff2f4))
* align access navigation ([a833afa](https://github.com/7K-Inari/inari-ui/commit/a833afa93d64ad6eab52b8b591756286a716b597))
* align addon adoption dialog actions ([055b090](https://github.com/7K-Inari/inari-ui/commit/055b0904d12553fbf9a5ca9e8096409000a82cab))
* align approval decision modal with approved design ([f35c336](https://github.com/7K-Inari/inari-ui/commit/f35c3364a03dea48cf1bb551704ee1e19d38d491))
* align audit log presentation ([fb30f49](https://github.com/7K-Inari/inari-ui/commit/fb30f49e1115d01e0ef864232ad9bd6e1d8c97ac))
* align catalog cards and error recovery ([25664b8](https://github.com/7K-Inari/inari-ui/commit/25664b854597268f246a2592df2f19a9597cf836))
* align cloud account status header ([a2d0fea](https://github.com/7K-Inari/inari-ui/commit/a2d0fea3d83627379587e3be67f9735c5db02e85))
* align cluster addons managed view ([a62604b](https://github.com/7K-Inari/inari-ui/commit/a62604b660bf3c704687308ee8d5dc4a05f2274b))
* align cluster status presentation ([702b027](https://github.com/7K-Inari/inari-ui/commit/702b027f42eb6136a41b03160e7f14533d6ef038))
* align deploy wizard actions and resource links ([9dd09df](https://github.com/7K-Inari/inari-ui/commit/9dd09df6c62046f2b9c82d2a1bcdf6fd1bec1381))
* align empty git repository actions ([5df5263](https://github.com/7K-Inari/inari-ui/commit/5df5263d531a95ee93c5faf755bdea8afccf64ee))
* align git repository defaults ([c9cecea](https://github.com/7K-Inari/inari-ui/commit/c9ceceadd0d82c038534896f3c3a62910c5d07cb))
* align git repository retry action ([7e7fd59](https://github.com/7K-Inari/inari-ui/commit/7e7fd59e70627a44f46ef9c467ccef4023d69b4e))
* align gitops template picker ([d7ead14](https://github.com/7K-Inari/inari-ui/commit/d7ead1473d959746066dbbd13d59d0ddf77d94e6))
* align identity settings headers ([ea700de](https://github.com/7K-Inari/inari-ui/commit/ea700deac27492a755d4a7eca75361fa7a0e8946))
* align notification and token headers ([12dd385](https://github.com/7K-Inari/inari-ui/commit/12dd3853642af7d03df2be588bc46839704da79d))
* align observability screens with approved boards ([9d35d9a](https://github.com/7K-Inari/inari-ui/commit/9d35d9a19d0ef0221c5dc897b0f64f28d5117ec9))
* align organization onboarding composition ([084e1d3](https://github.com/7K-Inari/inari-ui/commit/084e1d3e91e51c4ed15b41759b04b47f0ad39040))
* align organization settings headers ([83350c8](https://github.com/7K-Inari/inari-ui/commit/83350c8f9a7287e3180460634d6bbebe5f5cd060))
* align overview composition and resource links ([23e3cfa](https://github.com/7K-Inari/inari-ui/commit/23e3cfa709a8998dbea00090127373571c1227bb))
* align platform header ([3adc28a](https://github.com/7K-Inari/inari-ui/commit/3adc28a7bfe6167108259557a42d2de64c267420))
* align policy settings headers ([03e8b11](https://github.com/7K-Inari/inari-ui/commit/03e8b1146c8602358390f389f8916dc30824d1a5))
* align register wizard with approved design ([1a3eeee](https://github.com/7K-Inari/inari-ui/commit/1a3eeeee48ae36d6966da5121d92224d3e7e1910))
* align repo badges and delete return paths ([6204d22](https://github.com/7K-Inari/inari-ui/commit/6204d221de24753b3102dcd58e64ca553ae828d1))
* align repository deletion dialogs ([a14a530](https://github.com/7K-Inari/inari-ui/commit/a14a530bf73c8cf47245e02cf3ce834bdbe45268))
* align repository drawer actions ([7eeb741](https://github.com/7K-Inari/inari-ui/commit/7eeb741f13f84c0b36fcc9eaebd1527d563efba1))
* align repository registration actions ([38f602d](https://github.com/7K-Inari/inari-ui/commit/38f602dcfff629476903b9702e45e3c9fc8015e2))
* align resource filtering and route links ([841ff86](https://github.com/7K-Inari/inari-ui/commit/841ff86de0ab32214d28a1bb19c148918c535fc5))
* align shell with approved topbar composition ([499ee32](https://github.com/7K-Inari/inari-ui/commit/499ee321c04ade13130251866c637a8338da7be8))
* align tenant zones header ([80cadce](https://github.com/7K-Inari/inari-ui/commit/80cadcec0b21cab06a8f259568e147737018aa34))
* clarify addon prune confirmation ([d43f8af](https://github.com/7K-Inari/inari-ui/commit/d43f8af87726454c0e03b14de9490529b32af9ff))
* consume deploy artifact digest contract ([d59224e](https://github.com/7K-Inari/inari-ui/commit/d59224e6e5699a98fb3b1fb6ccf63e735ddc6794))
* explain discovered addon adoption ([c3a2d9b](https://github.com/7K-Inari/inari-ui/commit/c3a2d9baf91445792dd16a1746ee64a47255572e))
* **extensions:** preflight UI contract compatibility ([8808531](https://github.com/7K-Inari/inari-ui/commit/880853106dfa68aadf25ffbeeb5c319988b16b36))
* **extensions:** preflight UI contract compatibility ([72cfe46](https://github.com/7K-Inari/inari-ui/commit/72cfe46031aaca2b4b0bf4a80da4ddcb0729d7f6))
* finish observability template and mobile parity ([a99703b](https://github.com/7K-Inari/inari-ui/commit/a99703beeac42e3c709dfe69c8977ba549003f3d))
* label git repository loading state ([831f226](https://github.com/7K-Inari/inari-ui/commit/831f226f6357651c559a87e58d5d480ea514a9be))
* sync approved Penpot screens and design-system edges ([b55aed2](https://github.com/7K-Inari/inari-ui/commit/b55aed29523f907bfb0f1f9f01672d28ffb9a3c2))
* transcribe observability review boards ([d7c832d](https://github.com/7K-Inari/inari-ui/commit/d7c832dba94e0f05012e5f61618b160669ee15d7))
* **ui:** add verification policy and run status surfaces ([306ecfb](https://github.com/7K-Inari/inari-ui/commit/306ecfb0a00a93d58c2e708a051c6d505795a8a3))
* wire deployment observability wizards ([f4cca44](https://github.com/7K-Inari/inari-ui/commit/f4cca44c3b14973449290fea564b970869a089d0))


### Bug Fixes

* align catalog chart action with approved design ([a520c97](https://github.com/7K-Inari/inari-ui/commit/a520c97ac41b2b7241d986fc47a82f3916f36777))
* **api:** sync server 4.1.1 contract ([7dee208](https://github.com/7K-Inari/inari-ui/commit/7dee20867eff9f67d965d48a12260a1687705731))
* **api:** sync server 4.1.1 contract ([d332390](https://github.com/7K-Inari/inari-ui/commit/d332390c7f027b9bd2ea1f3efaaa9f6534fa76e7))
* enlarge approvals inbox mobile target ([822c951](https://github.com/7K-Inari/inari-ui/commit/822c95197ea66ff3f7925b49799ece9010f24c00))
* enlarge repository row mobile targets ([088ff6d](https://github.com/7K-Inari/inari-ui/commit/088ff6db715d9fa152e643db836c74cf9de07520))
* harden deliver filters and approval decisions ([527fade](https://github.com/7K-Inari/inari-ui/commit/527fade3f7274f4ba16dac73d0530820e3e53fb9))
* improve cloud account detail accessibility ([6bcc297](https://github.com/7K-Inari/inari-ui/commit/6bcc2976b5d43629c60b239a27f40125c6c10481))
* keep repo drawer open beneath delete modal ([92deb7e](https://github.com/7K-Inari/inari-ui/commit/92deb7e01bbbcbed6e8bab8cccb94ba3b731cce8))
* name rollout health progress ([38cb76c](https://github.com/7K-Inari/inari-ui/commit/38cb76c6028824a55583910fc0350f048ef18a2e))
* preserve literal resource search text ([35271ab](https://github.com/7K-Inari/inari-ui/commit/35271ab9e45ffd6b4f22380d2a394e0ac7e9233a))
* preserve org defaults save errors ([3a06367](https://github.com/7K-Inari/inari-ui/commit/3a06367a5ff936fa2bbc313f0089bdeac2b8fda5))
* refresh merged trusted source contract ([72c6bde](https://github.com/7K-Inari/inari-ui/commit/72c6bdec55283423855ed73434d0b8f75d9e2ceb))
* remove duplicate repo option names ([baefb97](https://github.com/7K-Inari/inari-ui/commit/baefb975207a405aa05590bbe3cb3f69f550ea71))
* reset observability selection on target change ([d4e2f26](https://github.com/7K-Inari/inari-ui/commit/d4e2f26dd13e2f72b825fb2ae4580557fed8fa43))
* review edited existing-instance observability plans ([c0c7dbe](https://github.com/7K-Inari/inari-ui/commit/c0c7dbe283ab1676d9b61916f75c39f3def602fd))
* show source health and package versions ([a8f6cb7](https://github.com/7K-Inari/inari-ui/commit/a8f6cb7f7fffa2daf344f6fbd13c60ce99516eb3))
* show trusted source health and package versions ([c640977](https://github.com/7K-Inari/inari-ui/commit/c640977a66188eb62af54b5a65846133c9393d8f))
* truncate long tenant context in shell ([c7a1439](https://github.com/7K-Inari/inari-ui/commit/c7a14394bf1305a58db0d14bf743655cc865c0c9))
* **ui:** derive spec digest server-side and stabilize run status polling ([6b193c4](https://github.com/7K-Inari/inari-ui/commit/6b193c46374b247d1e36496a990f32030a3bc53a))


### Code Refactoring

* stabilize template and route composition ([e6c801d](https://github.com/7K-Inari/inari-ui/commit/e6c801dba6f080c5874f9ea5e4cf8d5d162ea42c))

## [2.1.1](https://github.com/7K-Inari/inari-ui/compare/v2.1.0...v2.1.1) (2026-11-14)


### Bug Fixes

* **ext:** pin stable UI plugin SDK ([#192](https://github.com/7K-Inari/inari-ui/issues/192)) ([f22acc1](https://github.com/7K-Inari/inari-ui/commit/f22acc1e7404083ffcae55027367f5668c341d7a))

## [2.1.0](https://github.com/7K-Inari/inari-ui/compare/v2.0.0...v2.1.0) (2026-11-14)


### Features

* **access:** RBAC Phase A access console — unified members/teams/roles UI ([#84](https://github.com/7K-Inari/inari-ui/issues/84)) ([b87554a](https://github.com/7K-Inari/inari-ui/commit/b87554a2d344ecd790315ae4d60c938c8c11c727))
* **access:** role engine UI — role editor, role-entity matrix, permission projection ([#85](https://github.com/7K-Inari/inari-ui/issues/85)) ([68ab578](https://github.com/7K-Inari/inari-ui/commit/68ab57863408ae039b535bc88ccb5d5730555a4e))
* **catalog:** filter bar with search, facets, sort, and list view ([cb6b078](https://github.com/7K-Inari/inari-ui/commit/cb6b07852881d945208e8df4f448660e4c748032))
* **catalog:** filter bar with search, facets, sort, and list view ([f4f0fb8](https://github.com/7K-Inari/inari-ui/commit/f4f0fb8d14a5afdbff209e7a68ecf6e255a1afc9))
* **chart:** HA guardrails for inari-console (liveness probe, PDB, pod spreading) ([7d5037e](https://github.com/7K-Inari/inari-ui/commit/7d5037e017324f8833081f17373fb634f45dbdcc))
* **chart:** HA guardrails for inari-console (liveness probe, PDB, pod spreading) ([6d53854](https://github.com/7K-Inari/inari-ui/commit/6d53854e72227c9453fa7b606c8a2dbb8ae881f0))
* **clusters:** add Connect tab with kubeconfig download ([9fdea53](https://github.com/7K-Inari/inari-ui/commit/9fdea538f25607ea6abd558c8af8b6194ac111ac))
* **clusters:** add Connect tab with kubeconfig download ([72bb759](https://github.com/7K-Inari/inari-ui/commit/72bb759e9bb9a5d1158929d7be90cc149684763e))
* **clusters:** alternative inari-cli/kubelogin install options on Connect tab ([f6e6996](https://github.com/7K-Inari/inari-ui/commit/f6e6996a8cb8e16efb700b137e546eb2257f25ec))
* **deploys,clusters:** resource CRUD lifecycle + cluster delete lifecycle ([#83](https://github.com/7K-Inari/inari-ui/issues/83)) ([b632468](https://github.com/7K-Inari/inari-ui/commit/b6324687282c1fcda745c0609ebf1a3f12e916ce))
* **ext:** extension SSO session core — adapter, classifier, retry-once, zero-prompt redirect ([7c8398c](https://github.com/7K-Inari/inari-ui/commit/7c8398cb3fb862f61f5b69aeaa373f8249b1343b))
* **ext:** integrate SDK 0.1.7 typed errors and expose runWithSession seam ([2d4e469](https://github.com/7K-Inari/inari-ui/commit/2d4e469794b156d211f3202dc8a085ab3ca51ed1))
* **ext:** SSO callback route, denial UI, host session seam, tenant/logout cache clearing ([7867b58](https://github.com/7K-Inari/inari-ui/commit/7867b58abff7c68b1b45b481c8db1653faf2b3a3))
* **ext:** zero-prompt SSO bootstrap and re-auth surfacing for oidc-sso-session extensions (W4) ([05b3663](https://github.com/7K-Inari/inari-ui/commit/05b36639a7631099d4680f951ca5d5583aa9b040))
* **feature-flags:** platform + per-cluster kubectl-access toggles (kill-switch v2) ([#116](https://github.com/7K-Inari/inari-ui/issues/116)) ([61f01d8](https://github.com/7K-Inari/inari-ui/commit/61f01d8afc3ebbdddd804562e13edb6503c95b3d))
* multi-repo GitOps registry UI + cluster addons (Features A+C) ([#141](https://github.com/7K-Inari/inari-ui/issues/141)) ([aa3cac7](https://github.com/7K-Inari/inari-ui/commit/aa3cac7052ca7042e9674a2ffd348b5bac4562a4))
* **release:** move the inari-console chart to inari-release-bundle; semver edge releases ([#79](https://github.com/7K-Inari/inari-ui/issues/79)) ([2fc290a](https://github.com/7K-Inari/inari-ui/commit/2fc290a7df492fcf9bba9c585a12058b619ee048))
* rework UI/UX on 7k-design-system ([da2e678](https://github.com/7K-Inari/inari-ui/commit/da2e678ba1e9ce53dd63371c8a0d4c63c5030cb0))
* **settings:** git connections api adapter + mocks (W5) ([d923114](https://github.com/7K-Inari/inari-ui/commit/d923114ec1a391b7dbb0dc5c91636fb1fd1500b2))
* **settings:** git connections page (W5) ([b4ba7da](https://github.com/7K-Inari/inari-ui/commit/b4ba7da935966bbcbd276b659cf7dd6fef6610f9))
* **settings:** git connections page with connect/disconnect UX (W5) ([07aa05c](https://github.com/7K-Inari/inari-ui/commit/07aa05c6a1f1224fd960aef405fd57cfc1e75ea9))
* show source-qualified catalog identity ([#189](https://github.com/7K-Inari/inari-ui/issues/189)) ([c4d98f6](https://github.com/7K-Inari/inari-ui/commit/c4d98f659f77c3abc11d81a7e85a4b48b8b82a23))
* supported-addons version/values editing + GitOps-backed platform resources view ([#153](https://github.com/7K-Inari/inari-ui/issues/153)) ([170891e](https://github.com/7K-Inari/inari-ui/commit/170891e6a9050e34a4672c62ab8fc09db8b24fbd))
* **templates:** badge template identity scope and surface git fallback UX ([#76](https://github.com/7K-Inari/inari-ui/issues/76)) ([54c41a6](https://github.com/7K-Inari/inari-ui/commit/54c41a6f1e0849a6b8690157d009dd17a1fad9f0))


### Bug Fixes

* **api:** send Accept: application/json on all apiFetch calls ([#80](https://github.com/7K-Inari/inari-ui/issues/80)) ([f9f9250](https://github.com/7K-Inari/inari-ui/commit/f9f9250895bf143ec7ad32c54c68b8df23f693aa))
* **chart:** make HA unittest suite compatible with helm-unittest v0.8.2 ([943dc0e](https://github.com/7K-Inari/inari-ui/commit/943dc0e736b54bd7bf4c8d023206b7f33eeb7c6e))
* **ci:** push console bundle with valid OCI image config for Harbor/Trivy ([#185](https://github.com/7K-Inari/inari-ui/issues/185)) ([31a42d7](https://github.com/7K-Inari/inari-ui/commit/31a42d74a52683fef223a861055f5a5e90b06be9))
* **ext:** align host sharing and invocation ([#188](https://github.com/7K-Inari/inari-ui/issues/188)) ([415a087](https://github.com/7K-Inari/inari-ui/commit/415a087d97ebc33754eabd1a973110e3c2e76b42))
* **ext:** force re-bootstrap on typed session-expired (drop stale cache) ([49c46dc](https://github.com/7K-Inari/inari-ui/commit/49c46dce93531b55bd172f3c4f8ed8303b7ca53b))
* **ext:** surface remoteEntry fetch causes and validate registrations at add time ([#115](https://github.com/7K-Inari/inari-ui/issues/115)) ([7c8b08e](https://github.com/7K-Inari/inari-ui/commit/7c8b08ef5bf6b18b88a96c2fe0d02b08a66612e7))
* **git-connections:** map the real connection wire shape ([#81](https://github.com/7K-Inari/inari-ui/issues/81)) ([d7ba3ba](https://github.com/7K-Inari/inari-ui/commit/d7ba3ba3968706a8a022d70b5161127300a53a20))
* **settings:** align identity-clients + member-invite clients with the server contract ([#78](https://github.com/7K-Inari/inari-ui/issues/78)) ([7e4458d](https://github.com/7K-Inari/inari-ui/commit/7e4458d444966f97ee8e6039bb1f22abcd083943))
* **settings:** hide stale git connections while refetching on tenant switch ([500c8ae](https://github.com/7K-Inari/inari-ui/commit/500c8ae70db986292661a13d8fbf902b200599d5))

## [2.0.0](https://github.com/7K-Inari/inari-ui/compare/v1.6.1...v2.0.0) (2026-09-25)


### ⚠ BREAKING CHANGES

* **clusters:** helm-only agent install; drop kubectl manifest from register wizard ([#52](https://github.com/7K-Inari/inari-ui/issues/52))

### Features

* **api:** add caller-scoped listApprovalsInbox for the v1.6.0 aggregate ([265fa8a](https://github.com/7K-Inari/inari-ui/commit/265fa8a72c37af4133585216996f43a3fe4d0742))
* **api:** codegen client types from pinned OpenAPI contract; align UI with the real server surface ([124c300](https://github.com/7K-Inari/inari-ui/commit/124c300b78837c08bc02c89dc4580f9851019e1c))
* **api:** codegen client types from pinned OpenAPI contract; align UI with the real server surface ([b932a46](https://github.com/7K-Inari/inari-ui/commit/b932a46225829e9f19384cf56b793059c2be9fd4))
* **api:** migrate templates client to canonical scaffold-runs endpoints ([#63](https://github.com/7K-Inari/inari-ui/issues/63)) ([4cd47a8](https://github.com/7K-Inari/inari-ui/commit/4cd47a844cce2613d4e69538da47fb21922579b3))
* **audit:** audit-log viewer pagination + typecheck repair ([#65](https://github.com/7K-Inari/inari-ui/issues/65)) ([62cc607](https://github.com/7K-Inari/inari-ui/commit/62cc60717072b4e6495ce75987202bded429215e))
* **clusters:** helm-only agent install; drop kubectl manifest from register wizard ([#52](https://github.com/7K-Inari/inari-ui/issues/52)) ([dd4242c](https://github.com/7K-Inari/inari-ui/commit/dd4242c55a26c0485f3d58bcfa25154326e685fc))
* **overview:** add all-tenants home with org fan-out sections ([911ec98](https://github.com/7K-Inari/inari-ui/commit/911ec98a2695a8d7c732db70be950f94ea6a62fa))
* **overview:** add per-tenant overview page with cluster health and pending approvals cards ([2fe526d](https://github.com/7K-Inari/inari-ui/commit/2fe526dcdf17446a4239bc97f36ad77e1d28cbe7))
* **overview:** add resource health and drift cards to per-tenant overview ([5543500](https://github.com/7K-Inari/inari-ui/commit/5543500a2e2dabe22fbb8de17c44e4d7bfa4fa07))
* **overview:** add resource health and drift cards to per-tenant overview ([3f05f2d](https://github.com/7K-Inari/inari-ui/commit/3f05f2d73df79c96cc16c3a6eac2814be54b378b))
* **overview:** all-tenants home with org fan-out sections ([05552a7](https://github.com/7K-Inari/inari-ui/commit/05552a74c1088dfb52d680d03564bdda3c0bfdbc))
* **overview:** recent activity card, quick-actions gating, inline approve/reject ([84cc16c](https://github.com/7K-Inari/inari-ui/commit/84cc16c715a5ff146d1fdd824f64227f0906f811))
* **overview:** recent activity card, quick-actions gating, inline approve/reject ([31cf439](https://github.com/7K-Inari/inari-ui/commit/31cf4396e9c41f980cf119c646fa0fbc8badef56))
* **overview:** swap all-tenants approvals to the caller-scoped inbox aggregate ([aea46b8](https://github.com/7K-Inari/inari-ui/commit/aea46b877320d82b613166d505ce55b0f65a28df))
* **overview:** swap all-tenants approvals to the caller-scoped inbox aggregate ([3ef19d7](https://github.com/7K-Inari/inari-ui/commit/3ef19d7a62c62f9f71df6549a69976d7f1eae0c4))
* **secret-stores:** tenant-scoped ESO Secret Stores management page ([#64](https://github.com/7K-Inari/inari-ui/issues/64)) ([ae77eeb](https://github.com/7K-Inari/inari-ui/commit/ae77eeb48263d025a1885d9fec81efaa55536aeb))
* **settings:** add IdP brokering page with write-only secret (M6.W6) ([88de849](https://github.com/7K-Inari/inari-ui/commit/88de849017b6e4872d5d5f6bed3cfb637a105a78))
* **settings:** add org domains page with 409 claim-conflict handling (M6.W6) ([8457c9c](https://github.com/7K-Inari/inari-ui/commit/8457c9c2a41132b2e6da271842235629f8d60b82))
* **settings:** add SAML as second IdP provider for SSO brokering (M6.W8) ([4a8ec8c](https://github.com/7K-Inari/inari-ui/commit/4a8ec8c3573c74d92e4dc08d462537a8faa78821))
* **settings:** add SAML as second IdP provider for SSO brokering (M6.W8) ([8991f69](https://github.com/7K-Inari/inari-ui/commit/8991f69f5daf76e9ffb72aaf9769a19fde9456d5))
* **settings:** ESO secret-stores registry screen ([bec113b](https://github.com/7K-Inari/inari-ui/commit/bec113bd7923c26b433d5c0f2ce573b2169bdfa7))
* **settings:** ESO secret-stores registry screen ([fb8c906](https://github.com/7K-Inari/inari-ui/commit/fb8c906f95f01cb905e9f127e8d282ad34678871))
* **settings:** identity and approvals-config screens ([1c20c13](https://github.com/7K-Inari/inari-ui/commit/1c20c13a7c4444bcf5027bebc8480eecee0a928c))
* **settings:** identity and approvals-config screens ([465419e](https://github.com/7K-Inari/inari-ui/commit/465419e7b02a2eb709f21b2024a8440f4457ae37))
* **settings:** IdP brokering + login-routing domains screens (M6.W6) ([7936286](https://github.com/7K-Inari/inari-ui/commit/79362868c25f6088f227de2a6a29ffb09430c556))
* **settings:** org profile, members, teams, visibility, registration tokens screens ([6ae6341](https://github.com/7K-Inari/inari-ui/commit/6ae6341b723700e516f9ccfa1bd1642a74771479))
* **settings:** org profile, members, teams, visibility, registration tokens screens ([e05e283](https://github.com/7K-Inari/inari-ui/commit/e05e2836342ce52c7772bce1115f3bc69efa67b9))
* **settings:** settings subtree scaffold + policies and git screens ([ba590ad](https://github.com/7K-Inari/inari-ui/commit/ba590ad2409e39c5d97e81d59082d2d1535faf48))
* **settings:** settings subtree scaffold + policies and git screens ([df921e3](https://github.com/7K-Inari/inari-ui/commit/df921e3899c9a2021f442e367113be7f0b0b32c0))
* **settings:** tenant notifications settings page ([#50](https://github.com/7K-Inari/inari-ui/issues/50)) ([2b346b5](https://github.com/7K-Inari/inari-ui/commit/2b346b51206f0186338949c33bddd3efa4b11649))


### Bug Fixes

* **auth:** request organization:* scope on login ([#49](https://github.com/7K-Inari/inari-ui/issues/49)) ([5c315fc](https://github.com/7K-Inari/inari-ui/commit/5c315fc436e4a252a2fe7aeac7d44f4da42a6214))
* **build:** use absolute base URL so deep routes load real assets ([f861ccc](https://github.com/7K-Inari/inari-ui/commit/f861ccc4dfb3a58a7a4babe29aad7a74a0a927f2))
* **build:** use absolute base URL so deep routes load real assets ([f58e11b](https://github.com/7K-Inari/inari-ui/commit/f58e11b1396b896e91b337e6661dbd50760c2327))
* **catalog:** show version and channel per item, handle versionless items ([629cff7](https://github.com/7K-Inari/inari-ui/commit/629cff708530ed4139603c9fd9412576b7261e00))
* **catalog:** show version and channel per item, handle versionless items ([2c329ff](https://github.com/7K-Inari/inari-ui/commit/2c329ffed908698babcbeb8baff6e858ff3e745d))
* **clusters:** stop sending description on create — not in the API schema ([22e1fca](https://github.com/7K-Inari/inari-ui/commit/22e1fca25ba65e8ebaefdc86eb996ff7b2773244))
* **clusters:** stop sending description on create — not in the API schema ([4e65c0e](https://github.com/7K-Inari/inari-ui/commit/4e65c0e70103a8148e72e2e4261b9bdfc00abdf1))
* **console:** eliminate intermittent white screens (asset caching + root error boundary) ([4c03450](https://github.com/7K-Inari/inari-ui/commit/4c034504c536fd0ef9f0d0bb2140a90d02e5209e))
* **console:** MF host shares zod+SDK singletons; catalog template badge; container-name derivation ([#59](https://github.com/7K-Inari/inari-ui/issues/59)) ([d579eb1](https://github.com/7K-Inari/inari-ui/commit/d579eb1d0dab94147ad966a2be1e98265147d7d6))
* **console:** stop white-screening on stale cached index.html after deploys ([101e59c](https://github.com/7K-Inari/inari-ui/commit/101e59cb6cd220dfa533a06d6de8fccc18a99da4))
* **extensions:** entryGlobalName for dashed remote names ([#55](https://github.com/7K-Inari/inari-ui/issues/55)) ([fb706df](https://github.com/7K-Inari/inari-ui/commit/fb706dfd8babdec14d9cdb4e182e34dfd54f6fb0))
* **extensions:** load server-served UI remotes; tenant notifications settings page ([#54](https://github.com/7K-Inari/inari-ui/issues/54)) ([dfb8a5d](https://github.com/7K-Inari/inari-ui/commit/dfb8a5dcea2af3779777208cdf374fa00b48a709))
* **overview:** hide all-tenants activity card when every org is forbidden ([fe90f54](https://github.com/7K-Inari/inari-ui/commit/fe90f5489316254c07e55c29a11090af8f45a662))
* **overview:** link drift card to fleet drift tab ([20eda44](https://github.com/7K-Inari/inari-ui/commit/20eda4442a4a2f4e693fced25480be27abbad415))
* **overview:** settle org fan-out entries independently ([2f06040](https://github.com/7K-Inari/inari-ui/commit/2f060401c271140e2bce7e63de6ab1c2d7fae4ed))
* server-driven org capabilities, catalog latest-version selection ([#51](https://github.com/7K-Inari/inari-ui/issues/51)) ([80621eb](https://github.com/7K-Inari/inari-ui/commit/80621ebbf0a36def2d670ab722d8a2f086f95bb1))
* **settings:** QA fixes for expiry display, git form races, and mock id collisions ([68a0b5d](https://github.com/7K-Inari/inari-ui/commit/68a0b5da0b5fad249ccaf76b82c70ebf00ee878e))
* **settings:** scope provider fields to selected type on secret-store save ([129dffa](https://github.com/7K-Inari/inari-ui/commit/129dffa6671b0c0e49dc36b1a92af196ec1bd508))
* **shell:** add root error boundary so render errors degrade gracefully ([bad6828](https://github.com/7K-Inari/inari-ui/commit/bad6828f670b632d191b2d3e9279a09307c2de30))
* **tenants:** align create-tenant payload and envelope with tenancy API ([62cc0be](https://github.com/7K-Inari/inari-ui/commit/62cc0bed0e0ddba1f86d082b2256f244d2a748c3))
* **tenants:** align create-tenant payload and envelope with tenancy API ([399b659](https://github.com/7K-Inari/inari-ui/commit/399b659b1a6971fc3414fcb5f5f11fcf00224dae))


### Code Refactoring

* **api:** migrate platform/rbac/idp/me/secrets adapters to generated OpenAPI types ([#66](https://github.com/7K-Inari/inari-ui/issues/66)) ([30ad56f](https://github.com/7K-Inari/inari-ui/commit/30ad56f7f0702a7588f9c0a6aea508fc0d6bdae8))
* **clusters:** export shared clusterHealth state-to-status helper ([601e389](https://github.com/7K-Inari/inari-ui/commit/601e38920778297d2fc9f7f2d4b9651a71121628))
* **extensions:** type wire shapes from generated OpenAPI schema ([#62](https://github.com/7K-Inari/inari-ui/issues/62)) ([c5f2cae](https://github.com/7K-Inari/inari-ui/commit/c5f2cae538a032ea4a2211dc9e746095b24e5ff6))

## [1.6.1](https://github.com/7K-Inari/inari-ui/compare/v1.6.0...v1.6.1) (2026-09-05)


### Bug Fixes

* **ci:** stop publish race and sync chart extra-files in release PRs ([13ccde5](https://github.com/7K-Inari/inari-ui/commit/13ccde5d00977f635416237e5c4730ae78a89736))
* **ci:** stop publish race and sync chart extra-files in release PRs ([0dbad11](https://github.com/7K-Inari/inari-ui/commit/0dbad116bae1ef634e24967bae45562221c51553))

## [1.6.0](https://github.com/7K-Inari/inari-ui/compare/v1.5.1...v1.6.0) (2026-09-03)


### Features

* **auth:** drive create-organization visibility from /me/permissions ([38ea9f3](https://github.com/7K-Inari/inari-ui/commit/38ea9f39876f44e4eeca6f220c30c87382939935))
* **auth:** drive create-organization visibility from /me/permissions ([a0f3b59](https://github.com/7K-Inari/inari-ui/commit/a0f3b59992eb5236775b31e0462fedef577b9928))

## [1.5.1](https://github.com/7K-Inari/inari-ui/compare/v1.5.0...v1.5.1) (2026-08-30)


### Bug Fixes

* **ci:** publish chart to repo-scoped GHCR path and make package public ([#26](https://github.com/7K-Inari/inari-ui/issues/26)) ([0fb9925](https://github.com/7K-Inari/inari-ui/commit/0fb992536d1284ecf77cd8b6f1d430ce0d11feb1))

## [1.5.0](https://github.com/7K-Inari/inari-ui/compare/v1.4.0...v1.5.0) (2026-08-28)


### Features

* move inari-console chart from inari-helm-charts ([#23](https://github.com/7K-Inari/inari-ui/issues/23)) ([25a2409](https://github.com/7K-Inari/inari-ui/commit/25a240942a93e4f19eba0b1e1c3ab002675e5b6d))

## [1.4.0](https://github.com/7K-Inari/inari-ui/compare/v1.3.0...v1.4.0) (2026-08-28)


### Features

* **api:** add createTenant helper and MSW POST /tenants mock ([fc035c5](https://github.com/7K-Inari/inari-ui/commit/fc035c55f3c725d3c58fd4b2662b53c69225ae38))
* **auth:** add realm role helpers for platform-admin checks ([4520915](https://github.com/7K-Inari/inari-ui/commit/4520915fcce9e34c42b53f0ecfbb087d5288380b))
* **auth:** add silent org switching via prompt=none re-auth with interactive fallback ([cb3fb56](https://github.com/7K-Inari/inari-ui/commit/cb3fb56ae18da35b5c79f2d939f74d965e144f50))
* **auth:** fall back to interactive login when silent org re-auth fails ([b4caee5](https://github.com/7K-Inari/inari-ui/commit/b4caee5726ae50f79ae9233a09440bbf907de663))
* **auth:** harden organization claim parsing and add hasOrganization helper ([8b25444](https://github.com/7K-Inari/inari-ui/commit/8b25444ad83b51581a5ebd02bce7941f211dd3e7))
* **auth:** multi-organization tenant switching via silent re-authentication ([efaea04](https://github.com/7K-Inari/inari-ui/commit/efaea04066912240fe38160410c0abc537d666ce))
* **clusters:** add deleteCluster API and mock DELETE endpoint for pending registrations ([264e821](https://github.com/7K-Inari/inari-ui/commit/264e82158be99f0f2748a5e0be41abe134b0bfd8))
* **clusters:** add resume and cancel actions for pending clusters on detail page ([30e99c6](https://github.com/7K-Inari/inari-ui/commit/30e99c6cf9466cb723b855effe63093a47653bd4))
* **clusters:** add resume and cancel actions for pending registrations in cluster list ([fc1a188](https://github.com/7K-Inari/inari-ui/commit/fc1a188d79637112a048613c0e12b1ae36bedd63))
* **clusters:** allow fetching a fresh install manifest when resuming registration ([aad6e26](https://github.com/7K-Inari/inari-ui/commit/aad6e263a8bb953271f3c530fa40061f7544446f))
* **clusters:** resume and cancel pending cluster registrations ([ad424cf](https://github.com/7K-Inari/inari-ui/commit/ad424cf173fbd8613fd9468187b683a3cb3e3b55))
* **organizations:** add /create-organization route and platform-admin CTA in tenant switcher ([6324fab](https://github.com/7K-Inari/inari-ui/commit/6324fab22d8ed94f6040f9195c65ab7c6b5722a4))
* **organizations:** add create organization page and platform-admin CTA ([3765467](https://github.com/7K-Inari/inari-ui/commit/3765467667c2b7da84a462517557c5fa99b74aaf))
* **organizations:** add create organization page with slug validation and conflict handling ([20762b4](https://github.com/7K-Inari/inari-ui/commit/20762b499535adc96b8c482e72a47ccbdaaa05a5))
* **tenant:** switch organizations via silent re-authentication ([3e4cb2c](https://github.com/7K-Inari/inari-ui/commit/3e4cb2c75ba89e5753a32fa718142a3884ed843c))


### Bug Fixes

* **auth:** reject empty or whitespace org aliases in parsing and switching ([2330f30](https://github.com/7K-Inari/inari-ui/commit/2330f30ba4f108d637f8d5160796a56e7a2fab6f))
* **clusters:** prefill mandatory chart values in helm install command ([cdd7110](https://github.com/7K-Inari/inari-ui/commit/cdd71102d1b6dcaadc5b527fb4baa53946b482ee))
* **clusters:** prefill mandatory chart values in helm install command ([72ecadb](https://github.com/7K-Inari/inari-ui/commit/72ecadb38fcbd0264895088d916d6c47bd79f735))
* **clusters:** surface error when resuming a registration that no longer exists ([085562d](https://github.com/7K-Inari/inari-ui/commit/085562d84c26d85959fb67261d55ac412c0935d7))
* **organizations:** reject whitespace-only display names, trim before submit ([df8027d](https://github.com/7K-Inari/inari-ui/commit/df8027dca7c8cda266e79d73b8bc4843677c088d))

## [1.3.0](https://github.com/7K-Inari/inari-ui/compare/v1.2.0...v1.3.0) (2026-08-21)


### Features

* runtime console configuration via config.js ([ea68b1e](https://github.com/7K-Inari/inari-ui/commit/ea68b1e65177471b79af563c8a7989e5061b87d3))
* runtime console configuration via config.js ([2e57dc3](https://github.com/7K-Inari/inari-ui/commit/2e57dc35f0690eb7c57148c229ecdf6431c37790))

## [1.2.0](https://github.com/7K-Inari/inari-ui/compare/v1.1.0...v1.2.0) (2026-08-21)


### Features

* **api:** M3 client modules and mocks for cloud accounts, rbac, approvals, audit, platform, zones ([e4a1e24](https://github.com/7K-Inari/inari-ui/commit/e4a1e24b2fe31445d615a0f2b69ceabc8f4bcf3a))
* **api:** typed cluster client, polling hook, and msw mock control plane ([488ffa4](https://github.com/7K-Inari/inari-ui/commit/488ffa4c3a54870af322322eeb7bd79ab32ddcc7))
* app shell with full sidebar IA, header, tenant switcher, and placeholder pages ([7b1fc4b](https://github.com/7K-Inari/inari-ui/commit/7b1fc4b63337a3f84bf4e5515b6e8e2cd3168c49))
* **catalog:** add catalog, deploy and resources API clients with MSW mocks ([8b36af8](https://github.com/7K-Inari/inari-ui/commit/8b36af8a5262ed49fd1e4b4479bf2b6fb9c33b84))
* **catalog:** catalog browse page with source, category and cluster filters ([c5489a9](https://github.com/7K-Inari/inari-ui/commit/c5489a9b786629191ad4b8c913e759399ceabdf8))
* **catalog:** catalog browse, deploy wizard and resources inventory (M2-W2) ([9017083](https://github.com/7K-Inari/inari-ui/commit/9017083d9a3f374eb6d7cbad0ac481ac100d552f))
* **catalog:** catalog item detail with versions, schema preview and policy summary ([3b51ebe](https://github.com/7K-Inari/inari-ui/commit/3b51ebe0d11eb05eba9b4da523f156ccc153379b))
* **catalog:** schema-form renderer with ui-hints and policy transforms ([1714f0c](https://github.com/7K-Inari/inari-ui/commit/1714f0ce26deddffcbab4c37064647a9f1f1b03e))
* **catalog:** wire catalog, deploy wizard and resources routes ([3153d14](https://github.com/7K-Inari/inari-ui/commit/3153d148a5b949c06f2687afce4b98c57e47f83c))
* **cloud-accounts:** account list, AWS connect wizard with trust snippet and dry-run validation ([0310f0d](https://github.com/7K-Inari/inari-ui/commit/0310f0dc3b8d219de84e6b4110e6068d68d07402))
* **clusters:** cluster list, register wizard, and capabilities tab (M1 W2) ([d8f9c3f](https://github.com/7K-Inari/inari-ui/commit/d8f9c3f4c71158b98f331746363fcf0346d76972))
* **clusters:** register wizard with one-time token, install manifest, and live connection wait ([04d737b](https://github.com/7K-Inari/inari-ui/commit/04d737b9e09dc78756c920aa95a1c2e31981023b))
* **clusters:** tenant-scoped cluster list with status filter and empty state ([3776f17](https://github.com/7K-Inari/inari-ui/commit/3776f177c3d12234b37564259c7f809698164981))
* **deploys:** schema-driven deploy wizard with review and live status ([c86e01e](https://github.com/7K-Inari/inari-ui/commit/c86e01e75f34ffdc071aebafba33feba8b7b4cf7))
* **deploys:** surface request-time OPA policy denials with remediation guidance ([2ab4a3a](https://github.com/7K-Inari/inari-ui/commit/2ab4a3a69f76777f16b7a9062a94a6ed8295a119))
* **extensions:** extensions page with registry management ([d06eb03](https://github.com/7K-Inari/inari-ui/commit/d06eb030ae68007a4c5ba6ef4384f5a478e935be))
* **ext:** module federation host runtime and extension registry ([7d9700f](https://github.com/7K-Inari/inari-ui/commit/7d9700f94b7fd032b9d8f5be0387e0374dc6b91c))
* **ext:** wire blueprint slots into shell and pages ([01965fd](https://github.com/7K-Inari/inari-ui/commit/01965fdf2265b21ae76e10b0dbee5ead25511fb5))
* **fleet:** fleet overview, rollout detail with gates, drift, agent channels ([454d19a](https://github.com/7K-Inari/inari-ui/commit/454d19aa8e1365d2085f8b92a985fd016158b705))
* **governance:** approvals inbox/requested with reasoned decisions and filterable exportable audit log ([c0fbc3c](https://github.com/7K-Inari/inari-ui/commit/c0fbc3c53c312a6ce73d098937db451c80f96889))
* M0 app shell with OIDC login and tenant context ([fa7f225](https://github.com/7K-Inari/inari-ui/commit/fa7f2252bae850f0c6962b1d2caf1daa17cfd586))
* **m3:** cloud accounts, RBAC matrix, approvals/audit, platform, tenant zones, policy feedback UX ([7327058](https://github.com/7K-Inari/inari-ui/commit/7327058153aff92cc16717dc440b353b60a5837b))
* module federation host, extension slots, templates & fleet UI (M4-W2) ([ea85abc](https://github.com/7K-Inari/inari-ui/commit/ea85abca08666ed78f2bfb0d92ab7886786e3d83))
* **nav:** wire M3 routes and RBAC nav entry ([ee670f8](https://github.com/7K-Inari/inari-ui/commit/ee670f8644d565291521a50cd0b630fc2fcca1ad))
* OIDC auth with keycloak-js (realm inari, organization scope, token refresh) and tenant context with strict scoping ([f6f6b02](https://github.com/7K-Inari/inari-ui/commit/f6f6b028043fc9ab0c7bb1981ab11f92e5950686))
* **platform:** platform apps and tenant platform resources page ([934acc8](https://github.com/7K-Inari/inari-ui/commit/934acc8ddf7b1ebdb3566ee234356ae8a5dbad04))
* **rbac:** Keycloak group to tenant ClusterRole mapping matrix ([2d7bf20](https://github.com/7K-Inari/inari-ui/commit/2d7bf20e6254392ecd355386445d511bae7f4755))
* **resources:** resources inventory and instance detail ([0b1c371](https://github.com/7K-Inari/inari-ui/commit/0b1c371be859c5c6f3990676ce95b099db86fddc))
* **templates:** templates list and scaffolding wizard ([201cc4f](https://github.com/7K-Inari/inari-ui/commit/201cc4f9228a3f1e215da89a8a195d6b898cf5e1))
* **zones:** tenant zone vend wizard, lifecycle view, approval-gated decommission ([78ab1ad](https://github.com/7K-Inari/inari-ui/commit/78ab1adf216257ad90ace2790c42790da1a52a36))


### Bug Fixes

* align API layer with the real server contract; drop broken MF plugin ([00f1e33](https://github.com/7K-Inari/inari-ui/commit/00f1e33521daa8b835a5093ed7d87831ac3925a3))
* auth init failure handling, org claim parsing, refresh cleanup, mobile nav ([3341058](https://github.com/7K-Inari/inari-ui/commit/3341058fda04034788addb59b91800e5af872b50))
* **deploys:** revert cancelled-flag race in deploy status polling ([359ce64](https://github.com/7K-Inari/inari-ui/commit/359ce645edc2d8b64d5f48ef7f3166daa9f1a3ca))
* **fleet:** wire ClusterSet create/delete UI and stop terminal rollout polling ([994dd66](https://github.com/7K-Inari/inari-ui/commit/994dd66c2220022ef58146cb5c2538939cfc43f8))
* **schema-form:** contain RJSF ui:widget crashes behind a retrying boundary ([5b01814](https://github.com/7K-Inari/inari-ui/commit/5b0181484500ce4328286167271d5027c90414ea))
* **test:** guarantee localStorage in jsdom test environment ([73d88c1](https://github.com/7K-Inari/inari-ui/commit/73d88c1c72b64781400a7cd4aa1b64683cee686f))
* **test:** guarantee localStorage in jsdom test environment ([a789a11](https://github.com/7K-Inari/inari-ui/commit/a789a11dcca2c4990137c65bb1550ded91a89b25))
* **ui:** align API layer with the real server contract; drop broken MF plugin ([cae8b90](https://github.com/7K-Inari/inari-ui/commit/cae8b90665ed30555b3a93f9519d1142fe782813))

## [1.1.0](https://github.com/7K-Inari/inari-ui/compare/v1.0.0...v1.1.0) (2026-08-21)


### Features

* **api:** M3 client modules and mocks for cloud accounts, rbac, approvals, audit, platform, zones ([e4a1e24](https://github.com/7K-Inari/inari-ui/commit/e4a1e24b2fe31445d615a0f2b69ceabc8f4bcf3a))
* **catalog:** add catalog, deploy and resources API clients with MSW mocks ([8b36af8](https://github.com/7K-Inari/inari-ui/commit/8b36af8a5262ed49fd1e4b4479bf2b6fb9c33b84))
* **catalog:** catalog browse page with source, category and cluster filters ([c5489a9](https://github.com/7K-Inari/inari-ui/commit/c5489a9b786629191ad4b8c913e759399ceabdf8))
* **catalog:** catalog browse, deploy wizard and resources inventory (M2-W2) ([9017083](https://github.com/7K-Inari/inari-ui/commit/9017083d9a3f374eb6d7cbad0ac481ac100d552f))
* **catalog:** catalog item detail with versions, schema preview and policy summary ([3b51ebe](https://github.com/7K-Inari/inari-ui/commit/3b51ebe0d11eb05eba9b4da523f156ccc153379b))
* **catalog:** schema-form renderer with ui-hints and policy transforms ([1714f0c](https://github.com/7K-Inari/inari-ui/commit/1714f0ce26deddffcbab4c37064647a9f1f1b03e))
* **catalog:** wire catalog, deploy wizard and resources routes ([3153d14](https://github.com/7K-Inari/inari-ui/commit/3153d148a5b949c06f2687afce4b98c57e47f83c))
* **cloud-accounts:** account list, AWS connect wizard with trust snippet and dry-run validation ([0310f0d](https://github.com/7K-Inari/inari-ui/commit/0310f0dc3b8d219de84e6b4110e6068d68d07402))
* **deploys:** schema-driven deploy wizard with review and live status ([c86e01e](https://github.com/7K-Inari/inari-ui/commit/c86e01e75f34ffdc071aebafba33feba8b7b4cf7))
* **deploys:** surface request-time OPA policy denials with remediation guidance ([2ab4a3a](https://github.com/7K-Inari/inari-ui/commit/2ab4a3a69f76777f16b7a9062a94a6ed8295a119))
* **extensions:** extensions page with registry management ([d06eb03](https://github.com/7K-Inari/inari-ui/commit/d06eb030ae68007a4c5ba6ef4384f5a478e935be))
* **ext:** module federation host runtime and extension registry ([7d9700f](https://github.com/7K-Inari/inari-ui/commit/7d9700f94b7fd032b9d8f5be0387e0374dc6b91c))
* **ext:** wire blueprint slots into shell and pages ([01965fd](https://github.com/7K-Inari/inari-ui/commit/01965fdf2265b21ae76e10b0dbee5ead25511fb5))
* **fleet:** fleet overview, rollout detail with gates, drift, agent channels ([454d19a](https://github.com/7K-Inari/inari-ui/commit/454d19aa8e1365d2085f8b92a985fd016158b705))
* **governance:** approvals inbox/requested with reasoned decisions and filterable exportable audit log ([c0fbc3c](https://github.com/7K-Inari/inari-ui/commit/c0fbc3c53c312a6ce73d098937db451c80f96889))
* **m3:** cloud accounts, RBAC matrix, approvals/audit, platform, tenant zones, policy feedback UX ([7327058](https://github.com/7K-Inari/inari-ui/commit/7327058153aff92cc16717dc440b353b60a5837b))
* module federation host, extension slots, templates & fleet UI (M4-W2) ([ea85abc](https://github.com/7K-Inari/inari-ui/commit/ea85abca08666ed78f2bfb0d92ab7886786e3d83))
* **nav:** wire M3 routes and RBAC nav entry ([ee670f8](https://github.com/7K-Inari/inari-ui/commit/ee670f8644d565291521a50cd0b630fc2fcca1ad))
* **platform:** platform apps and tenant platform resources page ([934acc8](https://github.com/7K-Inari/inari-ui/commit/934acc8ddf7b1ebdb3566ee234356ae8a5dbad04))
* **rbac:** Keycloak group to tenant ClusterRole mapping matrix ([2d7bf20](https://github.com/7K-Inari/inari-ui/commit/2d7bf20e6254392ecd355386445d511bae7f4755))
* **resources:** resources inventory and instance detail ([0b1c371](https://github.com/7K-Inari/inari-ui/commit/0b1c371be859c5c6f3990676ce95b099db86fddc))
* **templates:** templates list and scaffolding wizard ([201cc4f](https://github.com/7K-Inari/inari-ui/commit/201cc4f9228a3f1e215da89a8a195d6b898cf5e1))
* **zones:** tenant zone vend wizard, lifecycle view, approval-gated decommission ([78ab1ad](https://github.com/7K-Inari/inari-ui/commit/78ab1adf216257ad90ace2790c42790da1a52a36))


### Bug Fixes

* align API layer with the real server contract; drop broken MF plugin ([00f1e33](https://github.com/7K-Inari/inari-ui/commit/00f1e33521daa8b835a5093ed7d87831ac3925a3))
* **deploys:** revert cancelled-flag race in deploy status polling ([359ce64](https://github.com/7K-Inari/inari-ui/commit/359ce645edc2d8b64d5f48ef7f3166daa9f1a3ca))
* **fleet:** wire ClusterSet create/delete UI and stop terminal rollout polling ([994dd66](https://github.com/7K-Inari/inari-ui/commit/994dd66c2220022ef58146cb5c2538939cfc43f8))
* **schema-form:** contain RJSF ui:widget crashes behind a retrying boundary ([5b01814](https://github.com/7K-Inari/inari-ui/commit/5b0181484500ce4328286167271d5027c90414ea))
* **test:** guarantee localStorage in jsdom test environment ([73d88c1](https://github.com/7K-Inari/inari-ui/commit/73d88c1c72b64781400a7cd4aa1b64683cee686f))
* **test:** guarantee localStorage in jsdom test environment ([a789a11](https://github.com/7K-Inari/inari-ui/commit/a789a11dcca2c4990137c65bb1550ded91a89b25))
* **ui:** align API layer with the real server contract; drop broken MF plugin ([cae8b90](https://github.com/7K-Inari/inari-ui/commit/cae8b90665ed30555b3a93f9519d1142fe782813))

## 1.0.0 (2026-08-14)


### Features

* **api:** typed cluster client, polling hook, and msw mock control plane ([488ffa4](https://github.com/7K-Inari/inari-ui/commit/488ffa4c3a54870af322322eeb7bd79ab32ddcc7))
* app shell with full sidebar IA, header, tenant switcher, and placeholder pages ([7b1fc4b](https://github.com/7K-Inari/inari-ui/commit/7b1fc4b63337a3f84bf4e5515b6e8e2cd3168c49))
* **clusters:** cluster list, register wizard, and capabilities tab (M1 W2) ([d8f9c3f](https://github.com/7K-Inari/inari-ui/commit/d8f9c3f4c71158b98f331746363fcf0346d76972))
* **clusters:** register wizard with one-time token, install manifest, and live connection wait ([04d737b](https://github.com/7K-Inari/inari-ui/commit/04d737b9e09dc78756c920aa95a1c2e31981023b))
* **clusters:** tenant-scoped cluster list with status filter and empty state ([3776f17](https://github.com/7K-Inari/inari-ui/commit/3776f177c3d12234b37564259c7f809698164981))
* M0 app shell with OIDC login and tenant context ([fa7f225](https://github.com/7K-Inari/inari-ui/commit/fa7f2252bae850f0c6962b1d2caf1daa17cfd586))
* OIDC auth with keycloak-js (realm inari, organization scope, token refresh) and tenant context with strict scoping ([f6f6b02](https://github.com/7K-Inari/inari-ui/commit/f6f6b028043fc9ab0c7bb1981ab11f92e5950686))


### Bug Fixes

* auth init failure handling, org claim parsing, refresh cleanup, mobile nav ([3341058](https://github.com/7K-Inari/inari-ui/commit/3341058fda04034788addb59b91800e5af872b50))
