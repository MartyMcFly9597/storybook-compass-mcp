import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { createToolError } from '../error-contract.js';
import { parseRecommendComponentArgs } from '../recommendation/parsing.js';
import { buildRecommendationPayload } from '../recommendation/public-output.js';
import { addStaleMetadataToPayload, loadCatalogWithCache } from './metadata-cache.js';
import { toTextAndStructured } from './json-response.js';
import { recommendComponentOutputSchema } from './output-schema.js';
import type { ToolDefinition } from './types.js';

export const recommendComponentToolDefinition: ToolDefinition = {
  name: 'recommend_component',
  description:
    'Recommends Compass components for a plain-language UI use case using deterministic metadata matching.',
  inputSchema: {
    type: 'object',
    properties: {
      useCase: {
        type: 'string',
        description:
          'Plain-language UI need to match against Compass metadata (for example: booking form input or pricing summary card).',
      },
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: 10,
        description:
          'Maximum recommendations to return. Defaults to 5 when omitted, with a hard maximum of 10.',
      },
    },
    required: ['useCase'],
    additionalProperties: false,
  },
  outputSchema: recommendComponentOutputSchema,
};

/**
 * Handles `recommend_component` requests using cached catalog metadata.
 */
export async function recommendComponent(rawArgs: unknown): Promise<CallToolResult> {
  const parsedArgs = parseRecommendComponentArgs(rawArgs);
  if (!parsedArgs.ok) {
    return parsedArgs.error;
  }

  const catalog = await loadCatalogWithCache();
  if (!catalog.ok) {
    return createToolError(catalog.error.code, catalog.error.message, catalog.error.details);
  }

  const payload = buildRecommendationPayload({
    useCase: parsedArgs.useCase,
    limit: parsedArgs.limit,
    catalog: catalog.value,
  });

  addStaleMetadataToPayload(payload, catalog.cacheInfo);

  return toTextAndStructured(payload);
}
