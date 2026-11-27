import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

export type ErrorCode =
  | 'NETWORK_ERROR'
  | 'ENDPOINT_UNAVAILABLE'
  | 'MALFORMED_RESPONSE'
  | 'UNSUPPORTED_STORYBOOK_VERSION'
  | 'INVALID_INPUT'
  | 'NO_RESULTS'
  | 'INTERNAL_ERROR';

export interface ErrorEnvelope {
  code: ErrorCode;
  message: string;
  retryable: boolean;
  details?: Record<string, unknown>;
}

const RETRYABLE: Record<ErrorCode, boolean> = {
  NETWORK_ERROR: true,
  ENDPOINT_UNAVAILABLE: true,
  MALFORMED_RESPONSE: false,
  UNSUPPORTED_STORYBOOK_VERSION: false,
  INVALID_INPUT: false,
  NO_RESULTS: false,
  INTERNAL_ERROR: false,
};

/**
 * Creates a normalized error envelope shared by MCP tool responses.
 */
export function createErrorEnvelope(
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>,
): ErrorEnvelope {
  return {
    code,
    message,
    retryable: RETRYABLE[code],
    ...(details ? { details } : {}),
  };
}

/**
 * Wraps an error envelope in MCP CallToolResult error format.
 */
export function createToolError(
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>,
): CallToolResult {
  return {
    isError: true,
    content: [
      {
        type: 'text',
        text: JSON.stringify(createErrorEnvelope(code, message, details)),
      },
    ],
  };
}
