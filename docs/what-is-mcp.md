# What Is MCP? (Plain-English)

MCP stands for Model Context Protocol.

Think of MCP like a universal USB port for AI assistants.

- The AI is the laptop.
- Your tools and data sources are devices.
- MCP is the standard plug that lets them talk safely.

Without MCP, every AI tool integration is custom and brittle.
With MCP, one protocol works across many tools.

## Why It Matters

MCP helps AI assistants do more than just chat.

Instead of guessing, an assistant can:

- read real project files
- run trusted tools
- fetch live system data
- return structured, auditable outputs

That means fewer made-up answers and more evidence-based responses.

## What This MCP Server Does

This repository runs an MCP server that reads published Storybook metadata for any design system.

In practical terms, it lets an AI assistant:

- discover components in your Storybook catalog
- recommend component patterns for UI needs
- inspect docs/examples metadata
- build recommendation matrices from live catalog data

## Simple Request Flow

1. You ask the assistant for a Compass recommendation.
2. The assistant calls this MCP server tool.
3. The server fetches Storybook metadata (`index.json`, `stories.json`).
4. The tool returns structured results (matches, confidence, notes).
5. The assistant summarizes the result for you.

## Why Network State Matters

This server depends on live HTTP access to the Storybook metadata endpoints.

If network policy, certificate trust, proxy, or VPN routing blocks access, the server can return `NETWORK_ERROR` or endpoint-unavailable responses.

## MCP In One Sentence

MCP is a standard way for AI assistants to call real tools and data sources so answers are grounded in live evidence, not guesses.
