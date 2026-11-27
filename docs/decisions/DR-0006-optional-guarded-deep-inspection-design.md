# DR-0006: Optional Guarded Deep Inspection Design

- Status: Proposed
- Date: 2026-05-26
- Supersedes: None
- Superseded by: None

## Problem

Structured metadata-first behavior is stable and should remain the default, but there is still demand for richer docs/source context in debugging workflows.

Any deeper inspection path increases risk (trust, injection, payload growth, SSRF-like URL abuse) and must stay additive, opt-in, bounded, and deterministic.

## Decision

This issue remains design-doc only. No runtime deep-inspection MCP tool is implemented here.

Future implementation must satisfy all constraints below.

### Source Strategy (preferred order)

1. Structured docs/source metadata endpoints (highest preference)
2. Source-adjacent docs artifacts (MDX/source snippets/package docs when available)
3. Rendered-page extraction only if no viable structured/source path exists

Constraint: no headless browser dependency unless no other viable path exists.

### URL Scope and Safety Policy

- Deep inspection must be scoped to configured `STORYBOOK_BASE_URL`; arbitrary target URLs are out of scope.
- Allow only `http`/`https` schemes.
- Reject localhost, loopback, and private RFC-1918 ranges by default.
- Allow local/private hosts only when explicitly enabled (for example: `STORYBOOK_ALLOW_LOCAL_HOST=true`).
- Validate requested story/docs ids before any network request and reject unknown ids.

### Trust Model and Confidence

- Structured metadata remains primary and highest trust.
- Docs/source-derived inferred content is lower trust.
- Rendered/raw extraction is lowest trust and must be labeled as such.
- Output should include explicit confidence/tier metadata so callers can distinguish authoritative vs inferred signals.

### Output Contract and Redaction

- Return compact deterministic JSON summaries only.
- Enforce strict payload ceilings and explicit truncation markers.
- Design target for follow-up implementation: maximum deep-inspection response payload is 50KB serialized JSON.
- Truncation marker shape should include: `truncated`, `truncationReason`, `originalBytes`, `returnedBytes`.
- Never return full raw document dumps.
- Explicitly disallow raw `<script>` blocks, inline event handlers, cascading iframe fetches from rendered `src` values, and full `<style>` block dumps.
- Redaction/truncation actions should be surfaced in summary metadata.

### Entry Policy

- If metadata marks entries as private/internal/deprecated, do not treat them as high-confidence output.
- Default policy should either skip these entries or return caution-marked summaries with reduced trust.

### Error Model

Use the standard MCP error envelope and keep behavior deterministic:

- Missing docs/source -> `NO_RESULTS`
- Unsupported story id / blocked URL / invalid scope -> `INVALID_INPUT`
- Oversized payload after budget checks -> `INVALID_INPUT` with `details.reason = "PAYLOAD_LIMIT_EXCEEDED"`
- Timeout/network failure -> `NETWORK_ERROR`
- Upstream malformed payload -> `MALFORMED_RESPONSE`

## Security and Test Gates (required before implementation)

- URL validation tests: enforce `STORYBOOK_BASE_URL` scoping and scheme restrictions.
- Network safety tests: reject localhost/loopback/private ranges unless explicit local opt-in is enabled.
- Input validation tests: invalid/unknown ids fail before network fetch.
- Payload budget tests: hard maximum bytes/items with deterministic truncation metadata.
- Redaction tests: prove no raw HTML/script/style dump and no inline event handler leakage.
- Determinism tests: same input -> same normalized summary shape/order.
- Regression tests: default metadata-only tools remain unchanged when deep inspection is disabled/unconfigured.

## Implementation Milestones (follow-up issues)

1. Contract design: define proposed deep-inspection response schema and confidence tiers.
2. Security primitives: implement URL policy validator and payload budget utilities.
3. Metadata-first docs/source adapter: implement structured/source inspection path only.
4. Optional rendered fallback (only if required): evaluate need and security posture before implementation.
5. Integration gates: add end-to-end tests, docs updates, and release notes.

## Consequences

- Current behavior remains metadata-first and unchanged by default.
- The project gains a concrete, reviewable plan without prematurely locking a runtime API/tool name.
- Follow-up work can be split and reviewed with explicit security checkpoints.

## Alternatives Considered

- Implement deep inspection directly in this issue: rejected.
- Permit arbitrary URL inspection for flexibility: rejected due to SSRF/security risk.
- Prioritize browser automation first: rejected in favor of structured/source-first approach.

## Evidence

- Issue: archived internal tracker (pre-public history)
- Guardrails baseline: `docs/decisions/DR-0005-raw-storybook-inspection-guardrails.md`
