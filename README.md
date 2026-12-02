# contracts

Schemas, specifications, golden vectors and shared tooling. Every other repository depends on this one, and this one depends on no other repository.

## Checks

    npm ci
    npm run lint
    npm run typecheck
    npm run brand:check
    npm run plan-ids:check
    npm test

TypeScript 7 type-checks this repository. A TypeScript 6 copy lives in `tools/ts6` for tools that need the compiler API: run `npm run ts6:install` to install it.

## About the name

The product name is a placeholder until the owner confirms it. It appears in source code only in `src/brand/index.mjs`. Metadata files may carry it: the package manifests and lock file, this readme, the changelog, `repos.json` and the rules text. A scripted rename changes the brand module and the `scope` field in `repos.json` and prints the metadata files that still need a manual edit.
