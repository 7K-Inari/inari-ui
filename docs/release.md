# Release flow and server contract channels

`release-please.yml` uses manifest PR-only mode (action v5.0.0 / release-please 17.6.0). `release.yml` is the sole post-merge detector. It creates the tag/Release, enforces the server OpenAPI contract, invokes `publish.yml`, and dispatches bundle chart sync. No second detector or tag-triggered publisher is allowed.

## Stable contract gate

Stable UI requires a strict stable `package.json.inariServerSpecVersion`. `scripts/assert-release-contract.sh` rejects RC, edge, main-*, latest, empty, arbitrary prerelease, and mixed-channel pins. `scripts/check-api-drift.sh` then verifies the generated snapshot against that exact server artifact. Stable publish retains exact, major/minor, and latest bundle aliases with cosign/SBOM/SLSA.

Re-pin with:

```sh
npm run sync:api -- X.Y.Z
npm run codegen
```

## RC contract gate and publication

Set `prerelease: true` only in a deliberate RC-request PR. Release-please proposes `X.Y.Z-rc.1` and subsequent RCs through the same human-gated Release PR lineage. UI RCs require an exact RC server OpenAPI pin; stable server pins are rejected in the RC channel and RC pins are rejected for stable UI.

Before requesting a UI RC, publish the selected server RC, then run:

```sh
npm run sync:api -- X.Y.Z-rc.N
npm run codegen
```

`publish.yml` retains the normal cosign/SBOM/SLSA jobs but emits only `ghcr.io/7k-inari/inari-ui-bundle:X.Y.Z-rc.N`; latest and major/minor aliases never move. Its `release-artifacts-<version>` manifest records source SHA, bundle digest, and `serverContract`. The bundle resolver additionally verifies this pin at the locked console source commit.

Promotion requires a published stable server OpenAPI artifact first. Re-pin UI to that stable version, set `prerelease: false`, and use the normal stable Release PR. Never retag an RC or perform a stable merge during an RC rehearsal.

See the [bundle RC operator runbook](https://github.com/7K-Inari/inari-release-bundle/blob/main/docs/release.md).
