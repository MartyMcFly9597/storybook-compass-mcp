# Issue 51 SEA Packaging Spike Implementation Plan

> **Implementation note:** Execute this plan task-by-task and verify each step before moving to the next.

**Goal:** Deliver a Windows x64 and Linux x64 SEA packaging spike with MCP-client executable verification, while preserving the existing Node maintainer path.

**Architecture:** Keep runtime/server behavior unchanged and layer packaging on top via scripts. Build a single SEA entry bundle, generate a SEA blob, inject it into a copied Node runtime per native host, and validate resulting binaries with the existing stdio smoke harness using command overrides.

**Tech Stack:** TypeScript, Node SEA, esbuild, postject, Vitest, GitHub Actions.

---

### Task 1: Add failing tests for smoke harness command overrides

**Files:**

- Modify: `tests/smoke-test-script.test.ts` (new)
- Modify: `scripts/smoke-test.mjs`

**Step 1: Write failing test**

- Add tests proving `scripts/smoke-test.mjs` can accept command/args overrides and still call `listTools` + `smoke_test`.

**Step 2: Run test to verify it fails**

- Run: `pnpm vitest run tests/smoke-test-script.test.ts`
- Expected: fail because override support is not implemented.

**Step 3: Write minimal implementation**

- Implement CLI/env override support in `scripts/smoke-test.mjs`.

**Step 4: Run test to verify it passes**

- Run: `pnpm vitest run tests/smoke-test-script.test.ts`
- Expected: pass.

**Step 5: Commit**

- `git add tests/smoke-test-script.test.ts scripts/smoke-test.mjs`
- `git commit -m "test: add smoke harness command override coverage"`

### Task 2: Add SEA build script for current platform

**Files:**

- Create: `scripts/sea-build.mjs`
- Modify: `package.json`

**Step 1: Write failing test**

- Add script-level test(s) for deterministic output path naming and platform metadata resolution.

**Step 2: Run test to verify it fails**

- Run targeted Vitest file.
- Expected: fail due to missing SEA builder.

**Step 3: Write minimal implementation**

- Add SEA builder script that:
  - Reads version from `package.json`.
  - Builds bundle with esbuild.
  - Writes SEA config and blob.
  - Copies host Node binary and injects blob with `postject`.
  - Emits artifact under `dist/sea/`.

**Step 4: Run tests**

- Run targeted tests and `pnpm build`.

**Step 5: Commit**

- `git add scripts/sea-build.mjs package.json tests/...`
- `git commit -m "feat: add SEA packaging script for native host"`

### Task 3: Wire executable verification path

**Files:**

- Modify: `scripts/smoke-test.mjs`
- Modify: `package.json`
- Create: `scripts/sea-verify.mjs`

**Step 1: Write failing test**

- Add tests for executable verification command construction and env override behavior.

**Step 2: Run test to verify it fails**

- Run targeted tests.

**Step 3: Write minimal implementation**

- Add `sea-verify.mjs` to invoke smoke-test against built artifact.
- Add npm scripts:
  - `package:sea`
  - `verify:sea`

**Step 4: Run tests and smoke checks**

- Run `pnpm test` and `pnpm smoke-test`.

**Step 5: Commit**

- Commit wiring and tests.

### Task 4: Add optional CI matrix workflow

**Files:**

- Create: `.github/workflows/sea-spike.yml`

**Step 1: Write failing validation (workflow lint/build dry run assumptions)**

- Ensure commands referenced by workflow exist.

**Step 2: Implement workflow**

- `workflow_dispatch` matrix: `windows-latest`, `ubuntu-latest`.
- Install deps, build, package SEA, verify executable via smoke harness.
- Upload artifacts.

**Step 3: Verify locally**

- Validate YAML and referenced scripts.

**Step 4: Commit**

- Commit workflow.

### Task 5: Update README and inspector docs

**Files:**

- Modify: `README.md`
- Modify: `docs/mcp-inspector-smoke-test.md`

**Step 1: Write failing docs expectation checks (if applicable) or document delta list**

- Ensure env var and executable-path docs include all 3 env vars.

**Step 2: Implement doc updates**

- Add executable packaging/verification commands.
- Document env behavior and stdout protocol note.

**Step 3: Verify quality checks**

- Run: `pnpm format:check` and `pnpm lint`.

**Step 4: Commit**

- Commit doc changes.

### Task 6: Full verification and Jira cross-reference

**Files:**

- Modify: Jira issue (external)

**Step 1: Run full repo verification**

- `pnpm format:check`
- `pnpm lint`
- `pnpm build`
- `pnpm test`
- `pnpm smoke-test`

**Step 2: Capture spike outcomes**

- Record commands/results and known limits.

**Step 3: Add Jira update**

- Post summary with branch/design doc/workflow references.

**Step 4: Commit final polish**

- Final commit for any test/doc adjustments from verification.
