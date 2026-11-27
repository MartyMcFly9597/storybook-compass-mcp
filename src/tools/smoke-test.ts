import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { createToolError } from '../error-contract.js';
import { isRecord } from '../utils/is-record.js';
import type { ToolDefinition } from './types.js';

export const smokeTestToolDefinition: ToolDefinition = {
  name: 'smoke_test',
  description: 'Returns a successful response from the Compass MCP scaffold.',
  inputSchema: {
    type: 'object',
    properties: {},
    additionalProperties: false,
  },
};

/**
 * Verifies baseline MCP wiring and returns a static success response.
 */
export async function smokeTest(rawArgs: unknown): Promise<CallToolResult> {
  if (rawArgs !== undefined && (!isRecord(rawArgs) || Object.keys(rawArgs).length > 0)) {
    return createToolError('INVALID_INPUT', 'smoke_test does not accept arguments.');
  }

  return {
    content: [
      {
        type: 'text',
        text: 'smoke_test succeeded',
      },
    ],
  };
}
