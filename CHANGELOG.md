# Changelog

Versions follow semantic versioning. Before 1.0 a minor version may break an interface and always carries a migration note. Deprecations are announced here before removal.

## Unreleased

## 0.3.0

Guarded atomic adjust, the database slot shape, number series and shared data conformance cases.

### Added

- Data API operation `adjust` (also a `batch` operation): a guarded atomic change of one row with up to 5 guards (`require`), a numeric `add` on `integer`, `bigint_string` and `money` columns (up to 10), and an optional `set`. The reference store, the schema, `types/data-api.d.ts` and `specs/data-api.md` carry it.
- `src/data-api/conformance-cases.mjs` (`TABLES`, `dataBackendCases`): the cases every data backend runs, with the adjust cases.
- `src/data-api/physical-name.mjs` (`physicalTableName`): the table name rule, cut with a hash to 63 characters.
- Number series: `specs/numbers.md`, `types/numbers.d.ts`, `src/numbers/reference-series.mjs` and the manifest capability `numbers:use`.
- Optional manifest fields `lock_timeout_ms` (100 to 30000, default 5000) and `statement_timeout_ms` (1000 to 120000, default 30000), the export `MIGRATION_TIMEOUTS`, and both fields filled by `normalizeManifest`.

### Changed

- The `database` slot shape is at contract version 0.3.0 with ten handlers: `ping`, `test_connection`, `query`, `begin`, `tx_query`, `commit`, `rollback`, `execute`, `migrate` and `close`. `execute` carries eight operations including `adjust`. A transaction is an id, every call may carry a connection descriptor, and values are plain data.
- `OPERATIONS` of the reference store has eight members and ends with `adjust`.
- Fixture manifests ask for sdk `^0.3.0`.

### Migration notes

Plugins must raise their sdk range to `^0.3.0`. A database provider must export the ten handlers of the 0.3.0 shape (it may refuse operations it does not support with `bad_input`) and must accept the optional `connection` descriptor on every call. Code that lists the data operations must expect eight, with `adjust` last. The manifest schema and the data API schema only gained optional fields and a new operation; existing manifests and calls stay valid.

## 0.2.0

Slot shapes for every slot and the manifest field required.

### Added

- `slot-shapes/<slot>.json` for all 20 slots (handler names, plain-data schemas, error codes, examples, rules and plugin cases as data), `schemas/slot-shape.schema.json`, the helpers in `src/slot-shapes/`, and `tools/slot-shapes-sync.mjs`, which writes handler names into `slots.json` and a spec per slot and checks both.
- Optional manifest field `required` (boolean, default false) for core plugins that cannot be disabled or removed.

### Changed

- `slots.json` lists the handlers of every slot; the 19 slots other than payment are at contract version 0.2.0.
- `specs/slot-payment.md` is generated from the payment shape and keeps the same facts.

### Migration notes

The manifest schema gained the optional field `required`; existing manifests stay valid and need no change. Slot suites no longer report shape pending: a plugin for one of the 19 slots must export the handlers listed in `slots.json` and pass the cases of its shape file. Manifests written for sdk 0.1 must raise their sdk range to ^0.2.0.

## 0.1.0

First public release of the contracts package: schemas, specs, vectors, and shared tooling.

### Migration notes

None.

### Added

### Changed

### Deprecated

Name what is deprecated, the version that deprecates it, and the version that removes it.

### Removed

### Fixed

### Security

### Migration notes

For every change that breaks a stable entry: what changed, who is affected, and the exact steps to update.
