# DR-0001: Storybook Access Strategy

- Status: Accepted
- Date: 2026-05-21
- Supersedes: None
- Superseded by: None

## Problem

The server needs a stable, read-only way to discover Compass data with predictable MCP outputs.

## Decision

- Use structured Storybook metadata (`index.json`, `stories.json`) as the primary source.
- Normalize metadata into internal canonical models before exposing tool outputs.
- Keep access read-only.
- Do not use HTML scraping as a default path.

## Consequences

- Structured metadata remains higher trust than rendered/raw content.
- Future raw inspection is optional and separately governed.

## Alternatives Considered

- HTML scraping first: rejected as too brittle and noisy.
- Mixed metadata + scraping by default: rejected for deterministic contract quality.

## Evidence

- Issue: archived internal tracker (pre-public history)
- Historical decision doc (removed in cleanup): commit `c60f3ee`
