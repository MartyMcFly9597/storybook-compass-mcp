import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createErrorEnvelope } from '../src/error-contract.js';
import { __resetMetadataCatalogCacheForTests } from '../src/tools/metadata-cache.js';

vi.mock('../src/storybook-metadata-client.js', () => ({
  loadStorybookMetadataCatalog: vi.fn(),
}));

import { loadStorybookMetadataCatalog } from '../src/storybook-metadata-client.js';
import {
  COMPASS_COMPONENTS_RESOURCE_URI,
  COMPASS_SERVER_HELP_RESOURCE_URI,
  listResourcesHandler,
  readResourceHandler,
} from '../src/resources/index.js';
import { callToolHandler, listToolsHandler } from '../src/tool-handlers.js';

const mockedLoadStorybookMetadataCatalog = vi.mocked(loadStorybookMetadataCatalog);

function makeReadRequest(uri: string): { method: 'resources/read'; params: { uri: string } } {
  return {
    method: 'resources/read',
    params: {
      uri,
    },
  };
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

function makeCatalog() {
  return {
    metadata: {
      auditTimestamp: '2026-05-21T00:00:00.000Z',
      storybookBaseUrl: 'https://storybook.example.com',
      storybookVersionMarker: 5,
    },
    coverage: {
      totalEntries: 2,
      withArgs: 1,
      withArgTypes: 1,
      docsEntries: 1,
      withTags: 2,
      withImportPath: 2,
      argsCoverage: 0.5,
      argTypesCoverage: 0.5,
      docsCoverage: 0.5,
      tagCoverage: 1,
      importPathCoverage: 1,
    },
    entries: [
      {
        id: 'button-primary',
        type: 'story' as const,
        title: 'Core/Button',
        name: 'Primary',
        componentPath: 'Core/Button',
        importPath: '/src/button.stories.ts',
        tags: ['autodocs'],
        fileName: 'src/button.stories.ts',
        hasStructuredArgs: true,
        hasStructuredArgTypes: true,
        hasDocsEntry: true,
        hasStructuredDocsBody: false,
        sourceEndpoints: ['index.json', 'stories.json'] as const,
        extractionNotes: [],
        sourceConfidence: 'high' as const,
      },
      {
        id: 'button-docs',
        type: 'docs' as const,
        title: 'Core/Button',
        name: 'Docs',
        componentPath: 'Core/Button',
        importPath: '/src/button.stories.ts',
        tags: ['autodocs'],
        fileName: 'src/button.stories.ts',
        hasStructuredArgs: false,
        hasStructuredArgTypes: false,
        hasDocsEntry: true,
        hasStructuredDocsBody: false,
        sourceEndpoints: ['index.json'] as const,
        extractionNotes: [],
        sourceConfidence: 'high' as const,
      },
    ],
    components: [
      {
        componentPath: 'Core/Button',
        title: 'Core/Button',
        storyIds: ['button-primary'],
        docsIds: ['button-docs'],
        tags: ['autodocs'],
        importPaths: ['/src/button.stories.ts'],
        fileNames: ['src/button.stories.ts'],
        hasDocsEntry: true,
      },
    ],
  };
}

describe('MCP resources', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    __resetMetadataCatalogCacheForTests();
    delete process.env.STORYBOOK_METADATA_CACHE_TTL_MS;
  });

  it('lists compass resources', () => {
    const result = listResourcesHandler();
    const uris = result.resources.map((resource) => resource.uri);

    expect(uris).toContain(COMPASS_COMPONENTS_RESOURCE_URI);
    expect(uris).toContain(COMPASS_SERVER_HELP_RESOURCE_URI);
  });

  it('reads compass://components as compact JSON', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(),
    });

    const result = await readResourceHandler(makeReadRequest(COMPASS_COMPONENTS_RESOURCE_URI));
    expect(result.contents).toHaveLength(1);

    const content = result.contents[0];
    expect(content?.mimeType).toBe('application/json');

    const payload = JSON.parse(parseResourceText(result.contents));
    expect(payload.components).toHaveLength(1);
    expect(payload.components[0]).toMatchObject({
      componentPath: 'Core/Button',
      title: 'Core/Button',
      storyIds: ['button-primary'],
      docsIds: ['button-docs'],
      tags: ['autodocs'],
      importPaths: ['/src/button.stories.ts'],
      hasDocsEntry: true,
      fileNames: ['src/button.stories.ts'],
    });
  });

  it('reads compass://server/help as markdown', async () => {
    const result = await readResourceHandler(makeReadRequest(COMPASS_SERVER_HELP_RESOURCE_URI));

    expect(result.contents).toHaveLength(1);
    const content = result.contents[0];
    expect(content?.mimeType).toBe('text/markdown');

    const text = parseResourceText(result.contents);
    expect(text).toContain('list_components');
    expect(text).toContain('get_catalog_quality_report');
    expect(text).toContain('compass://components');
    expect(text).toContain('structuredContent');
    expect(text).toContain('Structured docs body is not available in v1');
    expect(text).toContain('docs/decisions/DR-0005-raw-storybook-inspection-guardrails.md');
  });

  it('returns MCP error for unknown resource URI', async () => {
    await expect(
      readResourceHandler(makeReadRequest('compass://unknown/resource')),
    ).rejects.toThrow();
  });

  it('maps metadata load failure to MCP error when reading compass://components with no cache', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: false,
      error: createErrorEnvelope(
        'ENDPOINT_UNAVAILABLE',
        'Storybook metadata endpoints are unavailable.',
      ),
    });

    try {
      await readResourceHandler(makeReadRequest(COMPASS_COMPONENTS_RESOURCE_URI));
      expect.fail('Expected readResourceHandler to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect(error).toHaveProperty('data.code', 'ENDPOINT_UNAVAILABLE');
      expect(error).toHaveProperty('data.message', 'Storybook metadata endpoints are unavailable.');
      expect(error).toHaveProperty('data.retryable', true);
    }
  });

  it('does not include raw Storybook payloads in compass://components', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(),
    });

    const result = await readResourceHandler(makeReadRequest(COMPASS_COMPONENTS_RESOURCE_URI));
    const text = parseResourceText(result.contents);

    expect(text).not.toContain('"entries":{');
    expect(text).not.toContain('"stories":');
    expect(text).not.toContain('<iframe');
    expect(text).not.toContain('<html');
  });

  it('keeps existing tools working after resource registration changes', async () => {
    const toolList = listToolsHandler();
    expect(toolList.tools.map((tool) => tool.name)).toContain('list_components');

    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(),
    });

    const toolResult = await callToolHandler({
      method: 'tools/call',
      params: {
        name: 'list_components',
      },
    });

    expect(toolResult.isError).not.toBe(true);
  });
});
