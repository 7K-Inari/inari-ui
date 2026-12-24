# inari-ui

Web console for Inari: host shell + all first-party pages, design system, schema-form renderer (plan §6 #4, §8).

Stack: React, TypeScript, Vite, Tailwind, shadcn/ui, RJSF, Module Federation

Part of the **Inari** multi-tenant Internal Developer Platform (GitHub org `7K-Inari`).
Canonical architecture & development plan: [inari-docs/docs/architecture/inari-platform-plan.md](https://github.com/7K-Inari/inari-docs/blob/main/docs/architecture/inari-platform-plan.md)

## API contract

The committed OpenAPI snapshot comes only from a released server OCI artifact;
`inariServerSpecVersion` in `package.json` records that release. Run
`npm run sync:api -- <released-server-version>` to pull the snapshot and
regenerate `src/api/__generated__/schema.ts`. Do not use `edge`, `main`, or an
unreleased server source, and never hand-edit generated output.

## UI extensions

Registry entries and loaded remote manifests must both contain a valid
`contracts.ui` declaration. The console preflights registry metadata before
loading a remote, then requires the registry and remote declarations to match
and support the installed host/API ranges. Missing, malformed, mismatched, or
unsupported declarations are incompatible and expose no slots. Extensions
authored with the SDK's `createExtension` helper receive the compiling SDK's
declaration automatically.
