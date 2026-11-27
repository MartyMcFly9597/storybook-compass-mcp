import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

type StructuredPayload = Record<string, unknown>;

/**
 * Serializes a JSON-compatible value into MCP text content.
 */
export function toText(result: unknown): CallToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(result),
      },
    ],
  };
}

/**
 * Returns additive MCP structured output while preserving the legacy JSON text surface.
 */
export function toTextAndStructured(result: StructuredPayload): CallToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(result),
      },
    ],
    structuredContent: result,
  };
}
