# DR-0004: Distribution and Installation Model

- Status: Accepted
- Date: 2026-05-21
- Supersedes: None
- Superseded by: None

## Problem

The project needs one clear runtime path for MCP clients while maintaining contributor setup compatibility.

## Decision

- Primary maintainer path: local git clone + pnpm.
- Compatibility path: npm install and scripts.
- MCP clients should run `node dist/index.js` (built output).
- `pnpm start` / `npm start` are for manual local terminal use.
- Public package distribution is out of scope for v1.

## Consequences

- Setup stays simple while contracts evolve.
- Stdout protocol safety is preserved for MCP stdio clients.

## Alternatives Considered

- Publish to npm immediately: rejected as premature for evolving contracts.

## Evidence

- Issue: archived internal tracker (pre-public history)
- Runtime guidance: `README.md`
- Historical decision doc (removed in cleanup): commit `c60f3ee`
