# 📡 Compass Storybook Data Source Audit

Status: 🧾 Historical audit snapshot (captured 2026-05-21). Treat endpoint counts as point-in-time data. Host and entry names have been anonymized; counts and shapes reflect a real production Storybook instance.

- Audit date: 2026-05-21
- Storybook base URL: https://storybook.example.com
- Scope: initial audit + extraction strategy only

## 🗂️ Endpoint Inventory

| Endpoint                                   | HTTP | Result summary                                                                    | Usefulness                                                                                            |
| ------------------------------------------ | ---- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `/`                                        | 200  | Storybook shell HTML (includes runtime script references).                        | Low for direct extraction; useful as availability check only.                                         |
| `/index.json`                              | 200  | Structured index with top-level keys `v` and `entries`; `entries` count: 504.     | High. Primary discovery source for ids, titles, names, type (`story`/`docs`), tags, and import paths. |
| `/stories.json`                            | 200  | Structured story map with top-level keys `v` and `stories`; `stories` count: 504. | High for metadata enrichment (fileName/importPath/tags) and cross-checking ids.                       |
| `/iframe.html`                             | 200  | Runtime HTML container for Storybook preview/docs rendering.                      | Medium. Useful for rendered output access, but not a reliable structured metadata source.             |
| `/iframe.html?id=<storyId>&viewMode=story` | 200  | Rendered story page shell; content is runtime-driven HTML/JS.                     | Medium-low for machine extraction; likely requires browser/runtime parsing.                           |
| `/iframe.html?id=<docsId>&viewMode=docs`   | 200  | Rendered docs shell; content is runtime-driven HTML/JS.                           | Medium-low for machine extraction; likely requires browser/runtime parsing.                           |

## 📋 HTTP And Result Summary Notes

Evidence sampled from `https://storybook.example.com`:

- `/index.json`
  - Status: 200
  - Content-Type: `application/json`
  - Payload length: ~160 KB
  - Top-level keys: `v`, `entries`
  - Entry inventory: 504 total (`story`: 375, `docs`: 129)
- `/stories.json`
  - Status: 200
  - Content-Type: `application/json`
  - Payload length: ~271 KB
  - Top-level keys: `v`, `stories`
- `/iframe.html`
  - Status: 200
  - Content-Type: `text/html`
  - Payload length: ~17 KB
  - Runtime page; no directly embedded structured JSON payload detected in HTML response.

Representative structured record (`story` id: `core-design-tokens-colour--default`):

- `index.json.entries[storyId]` contains:
  - `type`, `id`, `name`, `title`, `importPath`, `tags`
- `stories.json.stories[storyId]` contains:
  - `id`, `name`, `title`, `importPath`, `tags`, `kind`, `story`, `parameters`
  - Observed `parameters` keys: `__id`, `docsOnly`, `fileName`

## 📈 Data Availability Assessment

Coverage below is based on sampled structured payloads from `/index.json` and `/stories.json`.

| Data needed                | Availability | Source                                 | Notes                                                                                          |
| -------------------------- | ------------ | -------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Component names            | High         | `index.json`, `stories.json`           | Available via `title` + `name` and id conventions.                                             |
| Story ids                  | High         | `index.json`, `stories.json`           | Stable `id` values available for indexing and lookups.                                         |
| Docs entries               | High         | `index.json`                           | `type: docs` entries present (129 observed).                                                   |
| Examples (story inventory) | High         | `index.json`, `stories.json`           | `type: story` entries present (375 observed).                                                  |
| Args/controls (structured) | Low          | `stories.json`                         | Observed `args` coverage: 0%; `argTypes` coverage: 0% in sampled payload.                      |
| Tags                       | High         | `index.json`, `stories.json`           | Observed tag coverage: 100%.                                                                   |
| Import paths               | High         | `index.json`, `stories.json`           | Observed coverage: 100%.                                                                       |
| Design tokens metadata     | Low-medium   | `title`, `id`, import path conventions | Design-token stories exist by naming taxonomy; no dedicated structured token payload observed. |

## 🧠 Structured Data vs HTML Parsing

Structured-first sources:

- `/index.json`
- `/stories.json`

Likely requires HTML/runtime parsing:

- `/iframe.html` views (`story` and `docs` modes) for rendered docs text, code examples, controls UI, and any runtime-only content.

Conclusion:

- For v1 extraction, treat `index.json` + `stories.json` as authoritative structured inputs.
- Defer DOM/runtime scraping to a later, explicitly scoped phase unless required for fields absent from structured metadata.

## 🌡️ Coverage Heatmap

| Area                         | Coverage   | Confidence  | Comment                                                            |
| ---------------------------- | ---------- | ----------- | ------------------------------------------------------------------ |
| Story/doc discovery          | High       | High        | Structured endpoint coverage is strong.                            |
| Component/story naming       | High       | High        | Present in both core JSON endpoints.                               |
| Tags and taxonomy            | High       | High        | Tags consistently available in sampled data.                       |
| Import/file linkage          | High       | Medium-High | Import path and fileName metadata available in structured records. |
| Structured args/controls     | Low        | Medium      | No args/argTypes observed in sampled payloads.                     |
| Rendered docs richness       | Medium     | Medium-Low  | Present in runtime HTML but not directly structured.               |
| Design-token semantic fields | Low-Medium | Medium-Low  | Discoverable by taxonomy, not by dedicated structured schema.      |

## ✅ Recommended Extraction Strategy

1. Build a JSON-first inventory pipeline from `/index.json` and `/stories.json`.
2. Normalize into a single internal model keyed by `storyId`.
3. Capture minimally required fields for v1:
   - `id`, `title`, `name`, `type`, `tags`, `importPath`, `fileName` (when present).
4. Treat args/controls/docs-body as optional enrichments and mark unsupported when absent.
5. Avoid runtime HTML parsing in audit scope; document it as an optional follow-up capability.

## 🧱 Recommended Schema Sketch For Normalization

Proposed normalized record per story/docs entry:

```json
{
  "id": "string",
  "type": "story|docs",
  "title": "string",
  "name": "string",
  "componentPath": "string|null",
  "importPath": "string|null",
  "tags": ["string"],
  "fileName": "string|null",
  "hasStructuredArgs": "boolean",
  "hasStructuredArgTypes": "boolean",
  "hasDocsEntry": "boolean",
  "hasStructuredDocsBody": "boolean",
  "sourceEndpoints": ["index.json", "stories.json"],
  "extractionNotes": "string|null"
}
```

Supporting aggregate metadata:

- `auditTimestamp`
- `storybookBaseUrl`
- `storybookVersionMarker` (from `v`)
- coverage counters (args, argTypes, docs, tags, importPath)

## ⚖️ Low-Coverage Decision Recommendation

Structured args/controls coverage is below 50% (observed at 0% in sampled payload).

Recommendation:

- For schema normalization and runtime tooling planning, declare args/controls as **best-effort, non-blocking** fields for v1.
- Keep v1 contract focused on discoverability metadata (id/title/name/type/tags/import path).
- If product requirements require controls data, plan a separate scoped task for runtime/DOM extraction with explicit performance and reliability constraints.

## 🤝 Handoff Notes

### For schema and normalization work

- Implement the normalized schema above using `/index.json` + `/stories.json` as primary inputs.
- Persist coverage metrics so downstream consumers can reason about missing fields.
- Add explicit nullability for optional fields (`args`, `argTypes`, docs content).

### For runtime component tooling

- Consume normalized schema outputs only.
- Do not rely on runtime HTML parsing for baseline behavior.
- Surface unsupported fields clearly to clients (for example: `argsUnavailable: true`).

## ⚠️ Known Risks And Unknowns

- Storybook output format can change across upgrades (`v` and payload shape drift).
- CDN/WAF/front-door behavior may vary by environment and could affect endpoint reachability.
- Runtime-rendered docs may contain valuable content not represented in structured JSON.
- Taxonomy quality depends on authoring conventions; title/tag consistency is not guaranteed.
- Design-token semantics are inferred from naming conventions unless a dedicated token source is exposed.
