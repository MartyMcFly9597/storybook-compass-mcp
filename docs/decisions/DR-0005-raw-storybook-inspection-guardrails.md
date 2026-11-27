# DR-0005: Raw Storybook Inspection Guardrails

- Status: Accepted
- Date: 2026-05-25
- Supersedes: None
- Superseded by: None

## Problem

Optional raw Storybook inspection can add useful detail but increases safety and contract risks.

## Decision

- Keep raw inspection opt-in and separate from metadata-first tools.
- Keep behavior read-only, input-validated, same-origin scoped, and payload-bounded.
- Return compact deterministic JSON summaries, not full raw document dumps.
- Apply timeout/size limits and map failures to the standard MCP error envelope.
- Treat raw extraction as lower-trust than structured metadata.

## Consequences

- Existing metadata tools remain stable and default.
- Any future raw-inspection work must satisfy explicit safety and test gates.

## Alternatives Considered

- Auto-fallback from structured metadata to raw scraping: rejected.

## Evidence

- Issue: archived internal tracker (pre-public history)
- Historical decision doc (removed in cleanup): commit `c60f3ee`
