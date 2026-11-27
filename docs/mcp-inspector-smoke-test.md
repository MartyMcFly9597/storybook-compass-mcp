# 🔬 MCP Inspector Smoke Test Flow

Status: ✅ Updated for current `main` tool surface (2026-05-25)

This document defines a repeatable end-to-end smoke test for the Storybook Compass MCP server using MCP Inspector with a local stdio server process.

## ✅ Prerequisites

- Local clone of this repository.
- Dependencies installed and project built:

```bash
pnpm install
pnpm build
```

Equivalent npm flow:

```bash
npm install
npm run build
```

- Optional for Storybook-backed checks:
  - `STORYBOOK_BASE_URL` set to a reachable Storybook host.

## 🚀 Launch MCP Inspector

Start MCP Inspector using the current MCP Inspector command for your environment, then configure the server with the stdio settings below.

Use MCP Inspector with a stdio server configuration that launches the built server entrypoint directly.

Package-manager scripts may print lifecycle output to stdout. MCP stdio expects stdout to contain only MCP protocol messages, so clients should launch the built server directly with `node dist/index.js`.

For workspace-level VS Code MCP config, prefer `"cwd": "${workspaceFolder}"` and open VS Code at the repository root.

If your MCP client does not support `${workspaceFolder}` interpolation, omit `cwd` or use an explicit absolute path.

Server process settings:

- `command`: `node`
- `args`: `['dist/index.js']`
- `cwd`: `${workspaceFolder}` when VS Code is opened at this repository root
- `env`: optional `STORYBOOK_BASE_URL` for Storybook-backed checks

Example server configuration shape:

```json
{
  "command": "node",
  "args": ["dist/index.js"],
  "cwd": "${workspaceFolder}",
  "env": {
    "STORYBOOK_BASE_URL": "https://your-storybook-host"
  }
}
```

### Optional executable server settings (SEA spike)

If you have built a local SEA artifact (`pnpm package:sea`), you can point MCP Inspector directly at the executable instead of Node.

- Windows x64 command example:
  - `command`: `dist/sea/storybook-compass-mcp-v{version}-win-x64.exe`
  - `args`: `[]`
- Linux x64 command example:
  - `command`: `dist/sea/storybook-compass-mcp-v{version}-linux-x64`
  - `args`: `[]`

For executable testing, keep environment values external in the MCP client config:

- `STORYBOOK_BASE_URL`
- `STORYBOOK_FETCH_TIMEOUT_MS`
- `STORYBOOK_METADATA_CACHE_TTL_MS`

Invalid timeout env values should emit warnings on stderr only and must not break stdout JSON-RPC communication.

## 🧪 Basic Smoke Checks (No Live Storybook Required)

Run these checks in MCP Inspector after connecting to the server.

1. Server startup

- Confirm MCP Inspector reports a successful connection to the server.

2. Tool discovery

- List tools.
- Expected tool names include:
  - `smoke_test`
  - `list_components`
  - `search_components`
  - `get_component_docs`
  - `recommend_component`
  - `create_component_recommendation_matrix`
  - `discover_foundation_entries`
  - `get_design_tokens`
  - `get_color_palette`
  - `get_typography_guidance`
  - `get_spacing_guidance`
  - `get_base_style_guidance`
  - `get_theme_usage_examples`
  - `get_component_style_dependencies`
  - `get_catalog_quality_report`
  - `refresh_metadata_cache`

3. Simple tool call

- Call `smoke_test` with empty arguments.
- Expected: success response containing `smoke_test succeeded`.

4. Resource discovery

- List resources.
- Expected URIs include:
  - `compass://components`
  - `compass://server/help`

5. Resource read

- Read `compass://server/help`.
- Expected: markdown help content referencing server capabilities.

6. Prompt discovery

- List prompts.
- Expected prompt includes `use_compass_components`.

7. Prompt retrieval

- Get prompt `use_compass_components`.
- Expected: text guidance that references component-oriented workflow.

## 🌐 Optional Storybook-Backed Checks

These checks validate metadata-backed operations and require `STORYBOOK_BASE_URL`.

1. Ensure `STORYBOOK_BASE_URL` is present in the server environment.
2. Call `list_components`.
3. Read `compass://components`.

Expected outcomes:

- If Storybook is reachable and valid: metadata-backed responses return component data.
- If `STORYBOOK_BASE_URL` is missing or Storybook is unreachable: failure should indicate endpoint/config access issues rather than server startup failure.

## 🩺 Troubleshooting

- Build not run:
  - Run `pnpm build` or `npm run build` before launching MCP Inspector.

- pnpm unavailable or Corepack disabled:
  - Enable Corepack: `corepack enable`
  - Verify pnpm works in your shell.
  - Or use npm directly: `npm install`.

- Missing `STORYBOOK_BASE_URL` for Storybook-backed checks:
  - Add `STORYBOOK_BASE_URL` to server environment and reconnect.

- Storybook unreachable:
  - Verify URL/network access.
  - Retry metadata-backed checks after connectivity is restored.

- Stale cache behavior:
  - Use `refresh_metadata_cache`.
  - If stale fallback exists, response may include stale metadata indicators.

- MCP client cannot find command/cwd:
  - Verify `command` is `node` and `args` includes `dist/index.js`.
  - If using `${workspaceFolder}` for `cwd`, open VS Code at this repository root.
  - If `${workspaceFolder}` is unsupported by the client, omit `cwd` or use an explicit absolute path.

- General regression check:
  - Run `pnpm smoke-test` and `pnpm test`
  - Or run `npm run smoke-test` and `npm run test`
