# DR-0003: Storybook Version Compatibility

- Status: Accepted
- Date: 2026-05-21
- Supersedes: None
- Superseded by: None

## Problem

The server needs explicit, testable rules for supported Storybook metadata shapes.

## Decision

- Support index metadata with `entries` and `v` markers `4` or `5`.
- Support stories metadata with `stories` and `v` markers `3`, `4`, or `5`.
- Allow missing `v` when shape is structurally valid for the endpoint.
- Treat unknown `v` markers as unsupported.

## Consequences

- Compatibility behavior is deterministic and fixture-testable.
- Unsupported shapes map to typed errors, not implicit fallthrough.

## Alternatives Considered

- Strict marker-only validation without shape checks: rejected.

## Evidence

- Issue: archived internal tracker (pre-public history)
- Fixtures: `tests/fixtures/storybook-index-*.json`, `tests/fixtures/storybook-stories-v3-*.json`
- Historical decision doc (removed in cleanup): commit `c60f3ee`
