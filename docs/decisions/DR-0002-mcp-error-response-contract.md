# DR-0002: MCP Error Response Contract

- Status: Accepted
- Date: 2026-05-21
- Supersedes: None
- Superseded by: None

## Problem

Tool handlers and metadata client failures need one consistent error envelope for clients.

## Decision

- Expected operational failures return `isError: true` with JSON text payload:
  - `code`
  - `message`
  - `retryable`
  - optional `details`
- Use standardized codes (`NETWORK_ERROR`, `ENDPOINT_UNAVAILABLE`, `MALFORMED_RESPONSE`, `UNSUPPORTED_STORYBOOK_VERSION`, `INVALID_INPUT`, `NO_RESULTS`, `INTERNAL_ERROR`).
- Return MCP errors for expected failures; throw only on unexpected programmer/runtime failures.

## Consequences

- Tool behavior is predictable across clients.
- Failure mapping remains testable and auditable.

## Alternatives Considered

- Per-tool ad hoc errors: rejected for inconsistency.

## Evidence

- Issue: archived internal tracker (pre-public history)
- Implementation: `src/error-contract.ts`
- Historical decision doc (removed in cleanup): commit `c60f3ee`
