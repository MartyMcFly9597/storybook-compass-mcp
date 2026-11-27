import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { createErrorEnvelope } from './error-contract.js';
import { getPromptHandler, listPromptsHandler } from './prompts/index.js';
import { callToolHandler, listToolsHandler } from './tool-handlers.js';
import { listResourcesHandler, readResourceHandler } from './resources/index.js';

const server = new McpServer(
  {
    name: 'storybook-compass-mcp',
    version: '0.1.0',
  },
  {
    capabilities: {
      prompts: {},
      resources: {},
      tools: {},
    },
  },
);

server.server.setRequestHandler(ListPromptsRequestSchema, async () => listPromptsHandler());

server.server.setRequestHandler(GetPromptRequestSchema, async (request) =>
  getPromptHandler(request),
);

server.server.setRequestHandler(ListResourcesRequestSchema, async () => listResourcesHandler());

server.server.setRequestHandler(ReadResourceRequestSchema, async (request) =>
  readResourceHandler(request),
);

server.server.setRequestHandler(ListToolsRequestSchema, async () => listToolsHandler());

server.server.setRequestHandler(CallToolRequestSchema, async (request) => callToolHandler(request));

async function main(): Promise<void> {
  const transport = new StdioServerTransport();

  try {
    await server.connect(transport);
  } catch (error: unknown) {
    const envelope = createErrorEnvelope(
      'INTERNAL_ERROR',
      'Server startup failed.',
      error instanceof Error ? { cause: error.message } : undefined,
    );
    console.error(JSON.stringify(envelope));
    process.exit(1);
  }
}

void main();
