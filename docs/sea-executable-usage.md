# SEA Executable Usage

This guide covers the built SEA executable for people who want to use the MCP
server without installing Node.js.

## What It Is

The SEA executable is the MCP server packaged as a single native binary. An MCP
client or agent starts it over stdio, then calls tools like `smoke_test`,
`list_components`, and `recommend_component`.

It is not a standalone chat app or shell. It is the server process that your
local MCP client launches.

## Quick Start

1. Build the executable:

```bash
pnpm package:sea
```

2. In your MCP client, set the server command to the built executable in
   `dist/sea/`.

Example:

```json
{
  "command": "dist/sea/storybook-compass-mcp-v0.1.0-win-x64.exe",
  "args": [],
  "cwd": "${workspaceFolder}"
}
```

3. Start the client or agent and ask it to use Compass tools.

The executable requires `STORYBOOK_BASE_URL` to be set to the base URL of a
published Storybook. Once set, it returns live Storybook-backed results without
any other setup.

## Supported SEA Targets

Current SEA packaging supports native host builds for:

- Windows x64 (`.exe`)
- Linux x64
- macOS x64 and arm64

Artifact naming convention:

- `storybook-compass-mcp-v<version>-win-x64.exe`
- `storybook-compass-mcp-v<version>-linux-x64`
- `storybook-compass-mcp-v<version>-macos-x64`
- `storybook-compass-mcp-v<version>-macos-arm64`

## CI Packaging And Latest Assets

The SEA workflow packages binaries on pushes to `main` and uploads them as CI
artifacts.

On `main`, the workflow also updates the mutable GitHub release tag
`sea-latest` with stable alias names:

- `storybook-compass-mcp-latest-win-x64.exe`
- `storybook-compass-mcp-latest-linux-x64`
- `storybook-compass-mcp-latest-macos-x64`
- `storybook-compass-mcp-latest-macos-arm64`

This gives consumers a predictable "latest" download path while preserving
versioned files for traceability.

## Expected Windows Warning During Packaging

When `pnpm package:sea` injects the SEA blob into the copied Node executable on
Windows, you may see:

```text
warning: The signature seems corrupted!
```

That warning is expected. The executable is being modified, so the original
Node signature no longer matches.

If your Windows device blocks unsigned executables, sign the final SEA binary
before verification.

## Managed Windows Devices

If the device blocks launch with `spawn EPERM` or a Windows Security policy
message, use the managed continuation command:

```bash
pnpm verify:sea:managed
```

That keeps local verification moving while still treating signing as the release
gate.

## Windows Signing Path

To sign the Windows SEA executable locally, provide a certificate thumbprint
and run:

```powershell
$env:SEA_SIGN_CERT_THUMBPRINT = 'YOUR_CERT_THUMBPRINT'
pnpm sign:sea:win
pnpm verify:sea
```

Convenience one-liner:

```powershell
$env:SEA_SIGN_CERT_THUMBPRINT = 'YOUR_CERT_THUMBPRINT'; pnpm package:sea:signed:win
```

Optional signing variables:

- `SEA_SIGNTOOL_PATH` (default `signtool`)
- `SEA_SIGN_DIGEST_ALG` (default `SHA256`)
- `SEA_SIGN_TIMESTAMP_DIGEST_ALG` (default `SHA256`)
- `SEA_SIGN_TIMESTAMP_URL` (default `http://timestamp.digicert.com`)
- `SEA_SIGN_FILE_DESCRIPTION` (default `Storybook Compass MCP SEA executable`)

## CI Signing

The `sea-spike` workflow can sign Windows artifacts before verification when the
repository secret `SEA_SIGN_CERT_THUMBPRINT` is set.

Optional repository or environment variables:

- `SEA_SIGNTOOL_PATH`
- `SEA_SIGN_DIGEST_ALG`
- `SEA_SIGN_TIMESTAMP_DIGEST_ALG`
- `SEA_SIGN_TIMESTAMP_URL`
- `SEA_SIGN_FILE_DESCRIPTION`

If the secret is not set, the workflow keeps the unsigned verification path and
manages policy blocks the same way as local verification.

## Verification Command Summary

- `pnpm package:sea` builds the executable.
- `pnpm verify:sea` runs strict verification.
- `pnpm verify:sea:managed` continues on managed Windows policy blocks.
- `pnpm sign:sea:win` signs the Windows executable when you have a certificate.
