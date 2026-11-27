# Issue 51 SEA Packaging Spike Design

## Context

The SEA packaging proposal (archived internal tracker) calls for a standalone executable distribution path so local MCP users can run this server without a host Node install. The agreed spike scope is Windows x64 and Linux x64 in one pass, while keeping `node dist/index.js` as the maintainer/runtime baseline.

## Goals

- Produce a repeatable SEA packaging path for Windows x64 and Linux x64.
- Preserve protocol safety: no non-JSON-RPC stdout pollution during MCP stdio traffic.
- Verify executable behavior through MCP client calls, not only CLI launch checks.
- Keep environment-based configuration external (`STORYBOOK_BASE_URL`, `STORYBOOK_FETCH_TIMEOUT_MS`, `STORYBOOK_METADATA_CACHE_TTL_MS`).

## Non-Goals

- Replacing the maintainer path (`node dist/index.js`).
- macOS executable delivery in this spike.
- Introducing alternate packagers (`pkg`, `nexe`) unless SEA fails a concrete requirement.

## Approach

1. Add a current-platform SEA packager script:
   - Build TypeScript output.
   - Bundle a single JS entry for SEA.
   - Emit SEA blob from config.
   - Inject blob into a copied Node runtime binary with `postject`.
   - Emit artifact name `storybook-compass-mcp-v{version}-{os}-{arch}[.exe]`.
2. Extend smoke-test tooling so command/args can target either Node entrypoint or built executable.
3. Add CI workflow-dispatch matrix (Windows, Linux) to build and verify SEA artifacts on native hosts.
4. Update README with executable usage, env var guidance, and validation commands.

## Verification Plan

- Local/CI checks for each platform artifact:
  - `list_tools` succeeds over stdio.
  - `smoke_test` succeeds over stdio.
- Env-driven runtime check:
  - Run smoke harness against executable with external env vars injected.
- Stdout hygiene checks:
  - Ensure invalid env warnings are emitted to stderr and do not break client calls.

## Risks

- SEA workflow specifics can differ by platform binary format.
- CI runners must have permissions/toolchain needed by `postject`.
- Network-dependent `refresh_metadata_cache` checks are environment sensitive; spike should avoid requiring external network success to pass baseline validation.

## Deliverables

- Packaging scripts and dependencies in `package.json`.
- SEA build helper script(s) under `scripts/`.
- CI workflow for optional cross-platform SEA artifact generation.
- README executable-path documentation and environment guidance.
- Verification notes for managed enterprise Windows signing constraints as follow-up gate.
