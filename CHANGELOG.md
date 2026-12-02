# Changelog

Versions follow semantic versioning. Before 1.0 a minor version may break an interface and always carries a migration note. Deprecations are announced here before removal.

## Unreleased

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
