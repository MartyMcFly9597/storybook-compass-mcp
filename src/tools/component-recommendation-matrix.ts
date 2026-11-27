import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { createToolError } from '../error-contract.js';
import { buildRecommendationMatrixPayload } from '../recommendation/matrix.js';
import { parseCreateComponentRecommendationMatrixArgs } from '../recommendation/parsing.js';
import { addStaleMetadataToPayload, loadCatalogWithCache } from './metadata-cache.js';
import { toText } from './json-response.js';
import type { ToolDefinition } from './types.js';

export const createComponentRecommendationMatrixToolDefinition: ToolDefinition = {
  name: 'create_component_recommendation_matrix',
  description:
    'Creates a generic component recommendation matrix for multiple UI needs using deterministic metadata matching.',
  inputSchema: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Optional report title included in the matrix output.',
      },
      uiNeeds: {
        type: 'array',
        items: {
          type: 'string',
        },
        minItems: 2,
        maxItems: 20,
        description:
          'Plain-language UI needs to evaluate (2-20 items), not only component names. Each item is matched independently.',
      },
    },
    required: ['uiNeeds'],
    additionalProperties: false,
  },
};

/**
 * Handles `create_component_recommendation_matrix` requests.
 */
export async function createComponentRecommendationMatrix(
  rawArgs: unknown,
): Promise<CallToolResult> {
  const parsedArgs = parseCreateComponentRecommendationMatrixArgs(rawArgs);
  if (!parsedArgs.ok) {
    return parsedArgs.error;
  }

  const catalog = await loadCatalogWithCache();
  if (!catalog.ok) {
    return createToolError(catalog.error.code, catalog.error.message, catalog.error.details);
  }

  const payload = buildRecommendationMatrixPayload({
    title: parsedArgs.title,
    uiNeeds: parsedArgs.uiNeeds,
    originalUiNeeds: parsedArgs.originalUiNeeds,
    dedupedCount: parsedArgs.dedupedCount,
    catalog: catalog.value,
  });

  addStaleMetadataToPayload(payload, catalog.cacheInfo);

  return toText(payload);
}
