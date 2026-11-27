import type {
  CallToolRequest,
  CallToolResult,
  ListToolsResult,
} from '@modelcontextprotocol/sdk/types.js';
import { createToolError } from './error-contract.js';
import {
  listComponents,
  listComponentsToolDefinition,
  searchComponents,
  searchComponentsToolDefinition,
} from './tools/component-discovery.js';
import { getComponentDocs, getComponentDocsToolDefinition } from './tools/component-docs.js';
export { __resetMetadataCatalogCacheForTests } from './tools/metadata-cache.js';
import {
  refreshMetadataCache,
  refreshMetadataCacheToolDefinition,
} from './tools/metadata-cache.js';
import {
  recommendComponent,
  recommendComponentToolDefinition,
} from './tools/component-recommendation.js';
import {
  createComponentRecommendationMatrix,
  createComponentRecommendationMatrixToolDefinition,
} from './tools/component-recommendation-matrix.js';
import {
  discoverFoundationEntries,
  discoverFoundationEntriesToolDefinition,
  getBaseStyleGuidance,
  getBaseStyleGuidanceToolDefinition,
  getColorPalette,
  getColorPaletteToolDefinition,
  getComponentStyleDependencies,
  getComponentStyleDependenciesToolDefinition,
  getDesignTokens,
  getDesignTokensToolDefinition,
  getSpacingGuidance,
  getSpacingGuidanceToolDefinition,
  getThemeUsageExamples,
  getThemeUsageExamplesToolDefinition,
  getTypographyGuidance,
  getTypographyGuidanceToolDefinition,
} from './tools/foundation-discovery.js';
import {
  getCatalogQualityReport,
  getCatalogQualityReportToolDefinition,
} from './tools/catalog-quality-report.js';
import { smokeTest, smokeTestToolDefinition } from './tools/smoke-test.js';

/**
 * Returns the complete MCP tool registry exposed by this server.
 */
export function listToolsHandler(): ListToolsResult {
  return {
    tools: [
      smokeTestToolDefinition,
      listComponentsToolDefinition,
      searchComponentsToolDefinition,
      getComponentDocsToolDefinition,
      recommendComponentToolDefinition,
      createComponentRecommendationMatrixToolDefinition,
      discoverFoundationEntriesToolDefinition,
      getDesignTokensToolDefinition,
      getColorPaletteToolDefinition,
      getTypographyGuidanceToolDefinition,
      getSpacingGuidanceToolDefinition,
      getBaseStyleGuidanceToolDefinition,
      getThemeUsageExamplesToolDefinition,
      getComponentStyleDependenciesToolDefinition,
      getCatalogQualityReportToolDefinition,
      refreshMetadataCacheToolDefinition,
    ],
  };
}

/**
 * Routes MCP tool calls to the matching runtime handler.
 */
export async function callToolHandler(request: CallToolRequest): Promise<CallToolResult> {
  if (request.params.name === 'smoke_test') {
    return smokeTest(request.params.arguments);
  }

  if (request.params.name === 'list_components') {
    return listComponents(request.params.arguments);
  }

  if (request.params.name === 'search_components') {
    return searchComponents(request.params.arguments);
  }

  if (request.params.name === 'get_component_docs') {
    return getComponentDocs(request.params.arguments);
  }

  if (request.params.name === 'recommend_component') {
    return recommendComponent(request.params.arguments);
  }

  if (request.params.name === 'create_component_recommendation_matrix') {
    return createComponentRecommendationMatrix(request.params.arguments);
  }

  if (request.params.name === 'discover_foundation_entries') {
    return discoverFoundationEntries(request.params.arguments);
  }

  if (request.params.name === 'get_design_tokens') {
    return getDesignTokens(request.params.arguments);
  }

  if (request.params.name === 'get_color_palette') {
    return getColorPalette(request.params.arguments);
  }

  if (request.params.name === 'get_typography_guidance') {
    return getTypographyGuidance(request.params.arguments);
  }

  if (request.params.name === 'get_spacing_guidance') {
    return getSpacingGuidance(request.params.arguments);
  }

  if (request.params.name === 'get_base_style_guidance') {
    return getBaseStyleGuidance(request.params.arguments);
  }

  if (request.params.name === 'get_theme_usage_examples') {
    return getThemeUsageExamples(request.params.arguments);
  }

  if (request.params.name === 'get_component_style_dependencies') {
    return getComponentStyleDependencies(request.params.arguments);
  }

  if (request.params.name === 'get_catalog_quality_report') {
    return getCatalogQualityReport(request.params.arguments);
  }

  if (request.params.name === 'refresh_metadata_cache') {
    return refreshMetadataCache(request.params.arguments);
  }

  return createToolError('INVALID_INPUT', `Unknown tool: ${request.params.name}`);
}
