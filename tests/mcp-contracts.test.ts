import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ErrorCode,
  McpError,
  type CallToolRequest,
  type CallToolResult,
} from '@modelcontextprotocol/sdk/types.js';
import { createErrorEnvelope, type ErrorEnvelope } from '../src/error-contract.js';
import { makeContractCatalog } from './fixtures/catalog-fixtures.js';
import type { CanonicalStorybookCatalog } from '../src/compass-schema.js';

vi.mock('../src/storybook-metadata-client.js', () => ({
  loadStorybookMetadataCatalog: vi.fn(),
}));

import { loadStorybookMetadataCatalog } from '../src/storybook-metadata-client.js';
import {
  __resetMetadataCatalogCacheForTests,
  callToolHandler,
  listToolsHandler,
} from '../src/tool-handlers.js';
import {
  COMPASS_COMPONENTS_RESOURCE_URI,
  COMPASS_SERVER_HELP_RESOURCE_URI,
  listResourcesHandler,
  readResourceHandler,
} from '../src/resources/index.js';

const mockedLoadStorybookMetadataCatalog = vi.mocked(loadStorybookMetadataCatalog);
const makeCatalog = makeContractCatalog;

function makeContractCatalogWithFoundationSignals(): CanonicalStorybookCatalog {
  const catalog = makeCatalog();

  catalog.entries.push(
    {
      id: 'forms-textinput--default',
      type: 'story',
      title: 'Forms/TextInput',
      name: 'Default',
      componentPath: 'Forms/TextInput',
      importPath: '/src/forms/text-input.stories.ts',
      tags: ['forms', 'input'],
      fileName: 'src/forms/text-input.stories.ts',
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'],
      extractionNotes: [],
      sourceConfidence: 'high',
    },
    {
      id: 'foundations-color-tokens--docs',
      type: 'docs',
      title: 'Foundations/ColorTokens',
      name: 'Color tokens',
      componentPath: 'Foundations/ColorTokens',
      importPath: '/src/forms/tokens/colors.docs.ts',
      tags: ['tokens', 'color', 'foundation'],
      fileName: 'src/forms/tokens/colors.docs.ts',
      hasStructuredArgs: false,
      hasStructuredArgTypes: false,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json'],
      extractionNotes: [],
      sourceConfidence: 'medium',
    },
  );

  catalog.components.push(
    {
      componentPath: 'Forms/TextInput',
      title: 'Forms/TextInput',
      storyIds: ['forms-textinput--default'],
      docsIds: [],
      tags: ['forms', 'input'],
      importPaths: ['/src/forms/text-input.stories.ts'],
      fileNames: ['src/forms/text-input.stories.ts'],
      hasDocsEntry: true,
    },
    {
      componentPath: 'Foundations/ColorTokens',
      title: 'Foundations/ColorTokens',
      storyIds: [],
      docsIds: ['foundations-color-tokens--docs'],
      tags: ['tokens', 'color', 'foundation'],
      importPaths: ['/src/forms/tokens/colors.docs.ts'],
      fileNames: ['src/forms/tokens/colors.docs.ts'],
      hasDocsEntry: true,
    },
  );

  return catalog;
}

function makeToolRequest(name: string, args?: Record<string, unknown>): CallToolRequest {
  return {
    method: 'tools/call',
    params: {
      name,
      ...(args ? { arguments: args } : {}),
    },
  };
}

function parseTextItem(result: CallToolResult): string {
  expect(result.content.length).toBeGreaterThan(0);
  const firstItem = result.content[0];
  expect(firstItem).toMatchObject({
    type: 'text',
  });

  if (firstItem?.type !== 'text') {
    throw new Error('Expected text content item in CallToolResult.');
  }

  return firstItem.text;
}

function expectStructuredMatchesText(result: CallToolResult): Record<string, unknown> {
  const textPayload = JSON.parse(parseTextItem(result)) as Record<string, unknown>;

  expect(result.structuredContent).toEqual(textPayload);

  return textPayload;
}

function parseResourceText(contents: Array<Record<string, unknown>>): string {
  expect(contents.length).toBeGreaterThan(0);
  const firstItem = contents[0];
  expect(firstItem).toHaveProperty('text');

  if (!firstItem || typeof firstItem.text !== 'string') {
    throw new Error('Expected text content item in ReadResourceResult.');
  }

  return firstItem.text;
}

function parseErrorEnvelope(result: CallToolResult): ErrorEnvelope {
  expect(result.isError).toBe(true);
  const text = parseTextItem(result);
  const envelope = JSON.parse(text) as ErrorEnvelope;

  expect(envelope).toEqual(
    expect.objectContaining({
      code: expect.any(String),
      message: expect.any(String),
      retryable: expect.any(Boolean),
    }),
  );

  return envelope;
}

function getInputPropertyDescription(
  tools: ReturnType<typeof listToolsHandler>['tools'],
  toolName: string,
  propertyName: string,
): string {
  const tool = tools.find((candidate) => candidate.name === toolName);
  expect(tool).toBeDefined();

  const schema = (tool?.inputSchema ?? {}) as Record<string, unknown>;
  const properties = (schema.properties ?? {}) as Record<string, unknown>;
  const propertySchema = (properties[propertyName] ?? {}) as Record<string, unknown>;
  const description = propertySchema.description;

  expect(typeof description).toBe('string');
  expect((description as string).trim().length).toBeGreaterThan(0);

  return (description as string).toLowerCase();
}

describe('MCP public contract validation', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    __resetMetadataCatalogCacheForTests();
    delete process.env.STORYBOOK_METADATA_CACHE_TTL_MS;
  });

  it('registers all expected MCP tools with stable unique names and JSON-schema-like input schemas', () => {
    const result = listToolsHandler();
    const names = result.tools.map((tool) => tool.name);

    expect(names).toEqual([
      'smoke_test',
      'list_components',
      'search_components',
      'get_component_docs',
      'recommend_component',
      'create_component_recommendation_matrix',
      'discover_foundation_entries',
      'get_design_tokens',
      'get_color_palette',
      'get_typography_guidance',
      'get_spacing_guidance',
      'get_base_style_guidance',
      'get_theme_usage_examples',
      'get_component_style_dependencies',
      'get_catalog_quality_report',
      'refresh_metadata_cache',
    ]);
    expect(new Set(names).size).toBe(names.length);

    for (const tool of result.tools) {
      expect(tool.inputSchema).toEqual(expect.any(Object));
      expect(tool.inputSchema).toMatchObject({
        type: 'object',
      });
    }

    const stableStructuredTools = [
      'recommend_component',
      'get_component_docs',
      'discover_foundation_entries',
      'get_component_style_dependencies',
      'get_catalog_quality_report',
    ];

    for (const tool of result.tools) {
      if (stableStructuredTools.includes(tool.name)) {
        expect(tool.outputSchema).toEqual(expect.any(Object));
        continue;
      }

      expect(tool.outputSchema).toBeUndefined();
    }
  });

  it('provides practical input property descriptions for high-traffic agent fields', () => {
    const result = listToolsHandler();

    const recommendUseCaseDescription = getInputPropertyDescription(
      result.tools,
      'recommend_component',
      'useCase',
    );
    expect(recommendUseCaseDescription).toMatch(/plain-language|plain language/);

    const recommendLimitDescription = getInputPropertyDescription(
      result.tools,
      'recommend_component',
      'limit',
    );
    expect(recommendLimitDescription).toContain('defaults');
    expect(recommendLimitDescription).toContain('maximum');

    const matrixNeedsDescription = getInputPropertyDescription(
      result.tools,
      'create_component_recommendation_matrix',
      'uiNeeds',
    );
    expect(matrixNeedsDescription).toMatch(/plain-language|plain language/);
    expect(matrixNeedsDescription).toMatch(/2-20|2 to 20/);

    const docsIdDescription = getInputPropertyDescription(result.tools, 'get_component_docs', 'id');
    expect(docsIdDescription).toContain('componentpath');
    expect(docsIdDescription).toContain('story id');
    expect(docsIdDescription).toContain('docs id');

    const docsExamplesDescription = getInputPropertyDescription(
      result.tools,
      'get_component_docs',
      'includeExamples',
    );
    expect(docsExamplesDescription).toContain('default');
    expect(docsExamplesDescription).toContain('metadata');

    const searchQueryDescription = getInputPropertyDescription(
      result.tools,
      'search_components',
      'query',
    );
    expect(searchQueryDescription).toContain('free-text');

    const searchLimitDescription = getInputPropertyDescription(
      result.tools,
      'search_components',
      'limit',
    );
    expect(searchLimitDescription).toContain('defaults');
    expect(searchLimitDescription).toContain('capped');

    const foundationCategoryDescription = getInputPropertyDescription(
      result.tools,
      'discover_foundation_entries',
      'category',
    );
    expect(foundationCategoryDescription).toContain('category');
    expect(foundationCategoryDescription).toContain('filter');

    const foundationQueryDescription = getInputPropertyDescription(
      result.tools,
      'discover_foundation_entries',
      'query',
    );
    expect(foundationQueryDescription).toContain('free-text');

    const foundationLimitDescription = getInputPropertyDescription(
      result.tools,
      'discover_foundation_entries',
      'limit',
    );
    expect(foundationLimitDescription).toContain('defaults');
    expect(foundationLimitDescription).toContain('maximum');

    const componentPathDescription = getInputPropertyDescription(
      result.tools,
      'get_component_style_dependencies',
      'componentPath',
    );
    expect(componentPathDescription).toContain('component path');
  });

  it('keeps metadata-only contract wording for docs and foundation tools', () => {
    const result = listToolsHandler();

    const docsTool = result.tools.find((tool) => tool.name === 'get_component_docs');
    expect(docsTool).toBeDefined();
    expect((docsTool?.description ?? '').toLowerCase()).toContain('metadata-derived');

    const foundationTool = result.tools.find((tool) => tool.name === 'discover_foundation_entries');
    expect(foundationTool).toBeDefined();
    const foundationDescription = (foundationTool?.description ?? '').toLowerCase();
    expect(foundationDescription).toContain('metadata-derived');
    expect(foundationDescription).toContain('not authoritative');

    const styleDependenciesTool = result.tools.find(
      (tool) => tool.name === 'get_component_style_dependencies',
    );
    expect(styleDependenciesTool).toBeDefined();
    const styleDependenciesDescription = (styleDependenciesTool?.description ?? '').toLowerCase();
    expect(styleDependenciesDescription).toContain('metadata-derived');
    expect(styleDependenciesDescription).toContain('not authoritative');
  });

  it('returns additive structuredContent for stable successful tool responses only', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValue({
      ok: true,
      value: makeContractCatalogWithFoundationSignals(),
    });

    const recommendResult = await callToolHandler(
      makeToolRequest('recommend_component', { useCase: 'booking form input', limit: 1 }),
    );
    expect(recommendResult.isError).not.toBe(true);
    const recommendPayload = expectStructuredMatchesText(recommendResult);
    expect(recommendPayload).toEqual(
      expect.objectContaining({
        recommendations: expect.any(Array),
        meta: expect.any(Object),
      }),
    );

    const docsResult = await callToolHandler(
      makeToolRequest('get_component_docs', { id: 'Forms/TextInput', includeExamples: true }),
    );
    expect(docsResult.isError).not.toBe(true);
    const docsPayload = expectStructuredMatchesText(docsResult);
    expect(docsPayload).toEqual(
      expect.objectContaining({
        component: expect.any(Object),
        sourceMetadata: expect.any(Object),
      }),
    );

    const foundationResult = await callToolHandler(
      makeToolRequest('discover_foundation_entries', { category: 'color', limit: 5 }),
    );
    expect(foundationResult.isError).not.toBe(true);
    const foundationPayload = expectStructuredMatchesText(foundationResult);
    expect(foundationPayload).toEqual(
      expect.objectContaining({
        entries: expect.any(Array),
        meta: expect.any(Object),
      }),
    );

    const dependenciesResult = await callToolHandler(
      makeToolRequest('get_component_style_dependencies', { componentPath: 'Forms/TextInput' }),
    );
    expect(dependenciesResult.isError).not.toBe(true);
    const dependenciesPayload = expectStructuredMatchesText(dependenciesResult);
    expect(dependenciesPayload).toEqual(
      expect.objectContaining({
        dependencies: expect.any(Array),
        meta: expect.any(Object),
      }),
    );

    const qualityResult = await callToolHandler(makeToolRequest('get_catalog_quality_report'));
    expect(qualityResult.isError).not.toBe(true);
    const qualityPayload = expectStructuredMatchesText(qualityResult);
    expect(qualityPayload).toEqual(
      expect.objectContaining({
        summary: expect.any(Object),
        foundationSignals: expect.any(Object),
      }),
    );
  });

  it('keeps error envelopes text-only for stable structured-output tools', async () => {
    const errorResult = await callToolHandler(makeToolRequest('get_component_docs', { id: '' }));

    expect(errorResult.isError).toBe(true);
    expect(errorResult.structuredContent).toBeUndefined();

    const envelope = parseErrorEnvelope(errorResult);
    expect(envelope.code).toBe('INVALID_INPUT');
  });

  it('returns MCP CallToolResult shape for successful tool calls', async () => {
    const smokeResult = await callToolHandler(makeToolRequest('smoke_test'));

    expect(smokeResult.isError).not.toBe(true);
    const smokeText = parseTextItem(smokeResult);
    expect(smokeText).toContain('smoke_test succeeded');

    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(),
    });

    const listResult = await callToolHandler(makeToolRequest('list_components'));
    expect(listResult.isError).not.toBe(true);

    const jsonText = parseTextItem(listResult);
    const payload = JSON.parse(jsonText) as Record<string, unknown>;
    expect(payload).toEqual(
      expect.objectContaining({
        components: expect.any(Array),
        meta: expect.any(Object),
      }),
    );
  });

  it('returns parseable JSON error envelopes for representative tool errors', async () => {
    const unknownTool = await callToolHandler(makeToolRequest('unknown_tool'));
    const unknownEnvelope = parseErrorEnvelope(unknownTool);
    expect(unknownEnvelope.code).toBe('INVALID_INPUT');

    const invalidInput = await callToolHandler(
      makeToolRequest('refresh_metadata_cache', { unexpected: true }),
    );
    const invalidEnvelope = parseErrorEnvelope(invalidInput);
    expect(invalidEnvelope.code).toBe('INVALID_INPUT');

    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: false,
      error: createErrorEnvelope(
        'ENDPOINT_UNAVAILABLE',
        'Storybook metadata endpoints are unavailable.',
      ),
    });

    const metadataFailure = await callToolHandler(makeToolRequest('list_components'));
    const metadataEnvelope = parseErrorEnvelope(metadataFailure);
    expect(metadataEnvelope).toMatchObject({
      code: 'ENDPOINT_UNAVAILABLE',
      message: 'Storybook metadata endpoints are unavailable.',
      retryable: true,
    });
  });

  it('registers expected MCP resources with stable unique URIs and descriptive metadata', () => {
    const result = listResourcesHandler();
    const uris = result.resources.map((resource) => resource.uri);

    expect(uris).toEqual([COMPASS_COMPONENTS_RESOURCE_URI, COMPASS_SERVER_HELP_RESOURCE_URI]);
    expect(new Set(uris).size).toBe(uris.length);

    for (const resource of result.resources) {
      expect(resource.name).toEqual(expect.any(String));
      expect(resource.title).toEqual(expect.any(String));
      expect(resource.description).toEqual(expect.any(String));
      expect(resource.mimeType).toEqual(expect.any(String));
    }
  });

  it('returns MCP ReadResourceResult shape for successful reads', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(),
    });

    const componentsResult = await readResourceHandler({
      method: 'resources/read',
      params: { uri: COMPASS_COMPONENTS_RESOURCE_URI },
    });

    expect(componentsResult.contents.length).toBeGreaterThan(0);
    const componentsContent = componentsResult.contents[0];
    expect(componentsContent?.uri).toBe(COMPASS_COMPONENTS_RESOURCE_URI);
    expect(componentsContent?.mimeType).toBe('application/json');
    const componentsText = parseResourceText(componentsResult.contents);
    expect(componentsText).toEqual(expect.any(String));
    expect(() => JSON.parse(componentsText)).not.toThrow();

    const helpResult = await readResourceHandler({
      method: 'resources/read',
      params: { uri: COMPASS_SERVER_HELP_RESOURCE_URI },
    });

    expect(helpResult.contents.length).toBeGreaterThan(0);
    const helpContent = helpResult.contents[0];
    expect(helpContent?.uri).toBe(COMPASS_SERVER_HELP_RESOURCE_URI);
    expect(helpContent?.mimeType).toBe('text/markdown');
    const helpText = parseResourceText(helpResult.contents);
    expect(helpText).toEqual(expect.any(String));
  });

  it('throws a valid MCP error for unknown resource URIs', async () => {
    try {
      await readResourceHandler({
        method: 'resources/read',
        params: { uri: 'compass://unknown/resource' },
      });
      expect.fail('Expected readResourceHandler to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(McpError);
      expect(error).toHaveProperty('code', ErrorCode.InvalidParams);
      expect(String((error as Error).message)).toContain(
        'Resource compass://unknown/resource not found',
      );
    }
  });

  it('preserves metadata error envelope details when components resource read fails', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: false,
      error: createErrorEnvelope(
        'ENDPOINT_UNAVAILABLE',
        'Storybook metadata endpoints are unavailable.',
        {
          endpoint: 'index.json',
        },
      ),
    });

    try {
      await readResourceHandler({
        method: 'resources/read',
        params: { uri: COMPASS_COMPONENTS_RESOURCE_URI },
      });
      expect.fail('Expected readResourceHandler to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(McpError);
      expect(error).toHaveProperty('code', ErrorCode.InternalError);
      expect(error).toHaveProperty('data.code', 'ENDPOINT_UNAVAILABLE');
      expect(error).toHaveProperty('data.message', 'Storybook metadata endpoints are unavailable.');
      expect(error).toHaveProperty('data.retryable', true);
      expect(error).toHaveProperty('data.details.endpoint', 'index.json');
    }
  });

  it('keeps public tool and resource payloads safe from raw Storybook/html dumps', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(),
    });

    const toolResult = await callToolHandler(makeToolRequest('list_components'));
    const toolText = parseTextItem(toolResult);
    expect(() => JSON.parse(toolText)).not.toThrow();
    expect(toolText).not.toContain('"stories":');
    expect(toolText).not.toContain('"entries":{');
    expect(toolText).not.toContain('<iframe');
    expect(toolText).not.toContain('<html');

    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(),
    });

    const resourceResult = await readResourceHandler({
      method: 'resources/read',
      params: { uri: COMPASS_COMPONENTS_RESOURCE_URI },
    });
    const resourceText = parseResourceText(resourceResult.contents);

    expect(() => JSON.parse(resourceText)).not.toThrow();
    expect(resourceText).not.toContain('"stories":');
    expect(resourceText).not.toContain('"entries":{');
    expect(resourceText).not.toContain('<iframe');
    expect(resourceText).not.toContain('<html');
  });

  it('keeps recommend_component payload shape stable for public contract consumers', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(),
    });

    const result = await callToolHandler(
      makeToolRequest('recommend_component', {
        useCase: 'Core/Button',
      }),
    );

    const payload = JSON.parse(parseTextItem(result)) as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(['meta', 'query', 'recommendations', 'resultType']);
    expect(payload.resultType).toBe('matches_found');
    expect(Object.keys((payload.meta as Record<string, unknown>) ?? {}).sort()).toEqual([
      'limit',
      'noMatch',
      'returned',
      'totalCandidates',
    ]);

    const firstRecommendation = (payload.recommendations as Array<Record<string, unknown>>)[0];
    expect(Array.isArray(firstRecommendation?.evidence)).toBe(true);
    expect(Array.isArray(firstRecommendation?.reasons)).toBe(true);
    expect(JSON.stringify(payload)).not.toContain('<iframe');
    expect(JSON.stringify(payload)).not.toContain('<html');
    expect(JSON.stringify(payload)).not.toContain('"stories":');
  });

  it('keeps recommendation matrix payload shape and row result types stable', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(),
    });

    const result = await callToolHandler(
      makeToolRequest('create_component_recommendation_matrix', {
        uiNeeds: ['Core/Button', 'unknown futuristic thing'],
      }),
    );

    const payload = JSON.parse(parseTextItem(result)) as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(['meta', 'rows', 'summary']);
    expect(Object.keys((payload.meta as Record<string, unknown>) ?? {}).sort()).toEqual([
      'originalUiNeeds',
      'processedUiNeeds',
    ]);

    const rows = payload.rows as Array<Record<string, unknown>>;
    expect(rows.length).toBe(2);
    for (const row of rows) {
      expect(['matches_found', 'no_match']).toContain(row.resultType);
    }

    const text = JSON.stringify(payload);
    expect(text).not.toContain('<iframe');
    expect(text).not.toContain('<html');
    expect(text).not.toContain('"entries":{');
  });

  it('keeps foundation discovery payload shape stable without legacy reasons fields', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeContractCatalogWithFoundationSignals(),
    });

    const result = await callToolHandler(makeToolRequest('discover_foundation_entries'));
    const payload = JSON.parse(parseTextItem(result)) as Record<string, unknown>;

    expect(Object.keys(payload).sort()).toEqual(['entries', 'guidance', 'meta', 'resultType']);
    expect(['foundations_found', 'not_found']).toContain(payload.resultType);
    expect(Object.keys((payload.meta as Record<string, unknown>) ?? {}).sort()).toEqual([
      'limit',
      'returned',
      'totalCandidates',
    ]);

    const text = JSON.stringify(payload);
    expect(text).not.toContain('"reasons"');
    expect(text).not.toContain('<iframe');
    expect(text).not.toContain('<html');
  });

  it('keeps style dependency payload shape stable without legacy reasons fields', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeContractCatalogWithFoundationSignals(),
    });

    const result = await callToolHandler(
      makeToolRequest('get_component_style_dependencies', {
        componentPath: 'Forms/TextInput',
      }),
    );
    const payload = JSON.parse(parseTextItem(result)) as Record<string, unknown>;

    expect(Object.keys(payload).sort()).toEqual([
      'componentPath',
      'dependencies',
      'guidance',
      'meta',
      'resultType',
    ]);
    expect(['dependency_hints_found', 'not_found']).toContain(payload.resultType);
    expect(Object.keys((payload.meta as Record<string, unknown>) ?? {}).sort()).toEqual([
      'returned',
      'totalCandidates',
    ]);

    const text = JSON.stringify(payload);
    expect(text).not.toContain('"reasons"');
    expect(text).not.toContain('<iframe');
    expect(text).not.toContain('<html');
  });

  it('keeps get_color_palette payload shape stable and explicit about unavailable states', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeContractCatalogWithFoundationSignals(),
    });

    const result = await callToolHandler(makeToolRequest('get_color_palette'));
    const payload = JSON.parse(parseTextItem(result)) as Record<string, unknown>;

    expect(Object.keys(payload).sort()).toEqual([
      'colors',
      'guidance',
      'meta',
      'resultType',
      'unavailable',
    ]);
    expect(['colors_found', 'not_found']).toContain(payload.resultType);
    expect(typeof payload.unavailable).toBe('boolean');
    expect(Object.keys((payload.meta as Record<string, unknown>) ?? {}).sort()).toEqual([
      'limit',
      'returned',
      'totalCandidates',
    ]);

    const text = JSON.stringify(payload);
    expect(text).not.toContain('<iframe');
    expect(text).not.toContain('<html');
    expect(text).not.toContain('"stories":');
  });

  it('includes color-token overlap entries in get_color_palette', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeContractCatalogWithFoundationSignals(),
    });

    const result = await callToolHandler(makeToolRequest('get_color_palette'));
    const payload = JSON.parse(parseTextItem(result)) as {
      colors: Array<{ id: string }>;
    };

    expect(payload.colors.map((entry) => entry.id)).toContain('foundations-color-tokens--docs');
  });

  const specializedFoundationContractCases: Array<{
    toolName:
      | 'get_design_tokens'
      | 'get_color_palette'
      | 'get_typography_guidance'
      | 'get_spacing_guidance'
      | 'get_base_style_guidance'
      | 'get_theme_usage_examples';
    fieldName: 'tokens' | 'colors' | 'typography' | 'spacing' | 'baseStyles' | 'themes';
    foundResultType: 'tokens_found' | 'colors_found' | 'guidance_found';
  }> = [
    { toolName: 'get_design_tokens', fieldName: 'tokens', foundResultType: 'tokens_found' },
    { toolName: 'get_color_palette', fieldName: 'colors', foundResultType: 'colors_found' },
    {
      toolName: 'get_typography_guidance',
      fieldName: 'typography',
      foundResultType: 'guidance_found',
    },
    {
      toolName: 'get_spacing_guidance',
      fieldName: 'spacing',
      foundResultType: 'guidance_found',
    },
    {
      toolName: 'get_base_style_guidance',
      fieldName: 'baseStyles',
      foundResultType: 'guidance_found',
    },
    {
      toolName: 'get_theme_usage_examples',
      fieldName: 'themes',
      foundResultType: 'guidance_found',
    },
  ];

  for (const specialized of specializedFoundationContractCases) {
    it(`keeps ${specialized.toolName} payload shape stable`, async () => {
      mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
        ok: true,
        value: makeContractCatalogWithFoundationSignals(),
      });

      const result = await callToolHandler(makeToolRequest(specialized.toolName));
      const payload = JSON.parse(parseTextItem(result)) as Record<string, unknown>;

      expect(Object.keys(payload).sort()).toEqual(
        [specialized.fieldName, 'guidance', 'meta', 'resultType', 'unavailable'].sort(),
      );
      expect([specialized.foundResultType, 'not_found']).toContain(payload.resultType);
      expect(typeof payload.unavailable).toBe('boolean');
      expect(Object.keys((payload.meta as Record<string, unknown>) ?? {}).sort()).toEqual([
        'limit',
        'returned',
        'totalCandidates',
      ]);

      const text = JSON.stringify(payload);
      expect(text).not.toContain('<iframe');
      expect(text).not.toContain('<html');
      expect(text).not.toContain('"stories":');
    });
  }

  it('keeps catalog quality payload shape and result type stable', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeContractCatalogWithFoundationSignals(),
    });

    const result = await callToolHandler(makeToolRequest('get_catalog_quality_report'));
    const payload = JSON.parse(parseTextItem(result)) as Record<string, unknown>;

    expect(Object.keys(payload).sort()).toEqual([
      'coverage',
      'foundationSignals',
      'guidance',
      'limitations',
      'meta',
      'resultType',
      'summary',
    ]);
    expect(payload.resultType).toBe('quality_report');
    expect(Object.keys((payload.meta as Record<string, unknown>) ?? {}).sort()).toEqual([
      'auditTimestamp',
      'storybookBaseUrl',
      'storybookVersionMarker',
    ]);

    const text = JSON.stringify(payload);
    expect(text).not.toContain('<iframe');
    expect(text).not.toContain('<html');
    expect(text).not.toContain('"stories":');
  });
});
