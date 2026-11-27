import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CallToolRequest, CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { createErrorEnvelope } from '../src/error-contract.js';
import type { CanonicalStorybookCatalog } from '../src/compass-schema.js';
import { makeDocsCatalog, makeGeneratedCatalog } from './fixtures/catalog-fixtures.js';

vi.mock('../src/storybook-metadata-client.js', () => ({
  loadStorybookMetadataCatalog: vi.fn(),
}));

import { loadStorybookMetadataCatalog } from '../src/storybook-metadata-client.js';
import {
  __resetMetadataCatalogCacheForTests,
  callToolHandler,
  listToolsHandler,
} from '../src/tool-handlers.js';

const mockedLoadStorybookMetadataCatalog = vi.mocked(loadStorybookMetadataCatalog);
const makeCatalog = makeGeneratedCatalog;

function makeRequest(name: string, args?: Record<string, unknown>): CallToolRequest {
  return {
    method: 'tools/call',
    params: {
      name,
      ...(args ? { arguments: args } : {}),
    },
  };
}

function textFromToolResult(result: CallToolResult): string {
  expect(result.content.length).toBeGreaterThan(0);

  const firstItem = result.content[0];
  expect(firstItem).toBeDefined();
  expect(firstItem).toMatchObject({ type: 'text' });

  if (firstItem?.type !== 'text') {
    throw new Error('Expected text content item in CallToolResult.');
  }

  return firstItem.text;
}

function makeRecommendationCatalog(): CanonicalStorybookCatalog {
  const entries = [
    {
      id: 'shell-globalheader--default',
      type: 'story' as const,
      title: 'Shell/GlobalHeader',
      name: 'Default',
      componentPath: 'Shell/GlobalHeader',
      importPath: '/src/shell/global-header.stories.ts',
      tags: ['navigation', 'header'],
      fileName: 'src/shell/global-header.stories.ts',
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
    {
      id: 'forms-textinput--default',
      type: 'story' as const,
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
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
    {
      id: 'forms-textinput--with-validation',
      type: 'story' as const,
      title: 'Forms/TextInput',
      name: 'With Validation',
      componentPath: 'Forms/TextInput',
      importPath: '/src/forms/text-input.stories.ts',
      tags: ['forms'],
      fileName: 'src/forms/text-input.stories.ts',
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'medium' as const,
    },
    {
      id: 'forms-button--primary',
      type: 'story' as const,
      title: 'Forms/Button',
      name: 'Primary CTA',
      componentPath: 'Forms/Button',
      importPath: '/src/forms/button.stories.ts',
      tags: ['forms', 'cta', 'action', 'button'],
      fileName: 'src/forms/button.stories.ts',
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
    {
      id: 'forms-datepicker--range',
      type: 'story' as const,
      title: 'Forms/DatePicker',
      name: 'Range Picker',
      componentPath: 'Forms/DatePicker',
      importPath: '/src/forms/date-picker.stories.ts',
      tags: ['forms', 'date', 'range', 'calendar'],
      fileName: 'src/forms/date-picker.stories.ts',
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
    {
      id: 'forms-incrementstepper--default',
      type: 'story' as const,
      title: 'Forms/IncrementStepper',
      name: 'Passenger Count',
      componentPath: 'Forms/IncrementStepper',
      importPath: '/src/forms/increment-stepper.stories.ts',
      tags: ['forms', 'stepper', 'counter', 'passenger'],
      fileName: 'src/forms/increment-stepper.stories.ts',
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
    {
      id: 'layout-card--default',
      type: 'story' as const,
      title: 'Layout/Card',
      name: 'Package Card',
      componentPath: 'Layout/Card',
      importPath: '/src/layout/card.stories.ts',
      tags: ['layout', 'card', 'container', 'summary'],
      fileName: 'src/layout/card.stories.ts',
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
  ];

  return {
    metadata: {
      auditTimestamp: '2026-05-21T00:00:00.000Z',
      storybookBaseUrl: 'https://storybook.example.com',
      storybookVersionMarker: 5,
    },
    coverage: {
      totalEntries: entries.length,
      withArgs: entries.length,
      withArgTypes: entries.length,
      docsEntries: 0,
      withTags: entries.length,
      withImportPath: entries.length,
      argsCoverage: 1,
      argTypesCoverage: 1,
      docsCoverage: 0,
      tagCoverage: 1,
      importPathCoverage: 1,
    },
    entries,
    components: [
      {
        componentPath: 'Shell/GlobalHeader',
        title: 'Shell/GlobalHeader',
        storyIds: ['shell-globalheader--default'],
        docsIds: [],
        tags: ['navigation', 'header'],
        importPaths: ['/src/shell/global-header.stories.ts'],
        fileNames: ['src/shell/global-header.stories.ts'],
        hasDocsEntry: true,
      },
      {
        componentPath: 'Forms/TextInput',
        title: 'Forms/TextInput',
        storyIds: ['forms-textinput--default', 'forms-textinput--with-validation'],
        docsIds: [],
        tags: ['forms', 'input'],
        importPaths: ['/src/forms/text-input.stories.ts'],
        fileNames: ['src/forms/text-input.stories.ts'],
        hasDocsEntry: true,
      },
      {
        componentPath: 'Forms/Button',
        title: 'Forms/Button',
        storyIds: ['forms-button--primary'],
        docsIds: [],
        tags: ['forms', 'cta', 'action', 'button'],
        importPaths: ['/src/forms/button.stories.ts'],
        fileNames: ['src/forms/button.stories.ts'],
        hasDocsEntry: true,
      },
      {
        componentPath: 'Forms/DatePicker',
        title: 'Forms/DatePicker',
        storyIds: ['forms-datepicker--range'],
        docsIds: [],
        tags: ['forms', 'date', 'range', 'calendar'],
        importPaths: ['/src/forms/date-picker.stories.ts'],
        fileNames: ['src/forms/date-picker.stories.ts'],
        hasDocsEntry: true,
      },
      {
        componentPath: 'Forms/IncrementStepper',
        title: 'Forms/IncrementStepper',
        storyIds: ['forms-incrementstepper--default'],
        docsIds: [],
        tags: ['forms', 'stepper', 'counter', 'passenger'],
        importPaths: ['/src/forms/increment-stepper.stories.ts'],
        fileNames: ['src/forms/increment-stepper.stories.ts'],
        hasDocsEntry: true,
      },
      {
        componentPath: 'Layout/Card',
        title: 'Layout/Card',
        storyIds: ['layout-card--default'],
        docsIds: [],
        tags: ['layout', 'card', 'container', 'summary'],
        importPaths: ['/src/layout/card.stories.ts'],
        fileNames: ['src/layout/card.stories.ts'],
        hasDocsEntry: true,
      },
    ],
  };
}

function makeGapThresholdCatalog(): CanonicalStorybookCatalog {
  const entries = [
    {
      id: 'panels-alpha--default',
      type: 'story' as const,
      title: 'Panels/Utility',
      name: 'Default',
      componentPath: 'Panels/Utility',
      importPath: '/src/panels/utility.stories.ts',
      tags: ['alpha'],
      fileName: 'src/panels/utility.stories.ts',
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
    {
      id: 'panels-alpha-control--default',
      type: 'story' as const,
      title: 'Panels/AlphaControl',
      name: 'Default',
      componentPath: 'Panels/AlphaControl',
      importPath: '/src/panels/control.stories.ts',
      tags: ['alpha'],
      fileName: 'src/panels/control.stories.ts',
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
  ];

  return {
    metadata: {
      auditTimestamp: '2026-05-22T00:00:00.000Z',
      storybookBaseUrl: 'https://storybook.example.com',
      storybookVersionMarker: 5,
    },
    coverage: {
      totalEntries: entries.length,
      withArgs: entries.length,
      withArgTypes: entries.length,
      docsEntries: 0,
      withTags: entries.length,
      withImportPath: entries.length,
      argsCoverage: 1,
      argTypesCoverage: 1,
      docsCoverage: 0,
      tagCoverage: 1,
      importPathCoverage: 1,
    },
    entries,
    components: [
      {
        componentPath: 'Panels/Utility',
        title: 'Panels/Utility',
        storyIds: ['panels-alpha--default'],
        docsIds: [],
        tags: ['alpha'],
        importPaths: ['/src/panels/utility.stories.ts'],
        fileNames: ['src/panels/utility.stories.ts'],
        hasDocsEntry: true,
      },
      {
        componentPath: 'Panels/AlphaControl',
        title: 'Panels/AlphaControl',
        storyIds: ['panels-alpha-control--default'],
        docsIds: [],
        tags: ['alpha'],
        importPaths: ['/src/panels/control.stories.ts'],
        fileNames: ['src/panels/control.stories.ts'],
        hasDocsEntry: true,
      },
    ],
  };
}

function makeNonFoundationCatalog(): CanonicalStorybookCatalog {
  const entries = [
    {
      id: 'booking-widget--default',
      type: 'story' as const,
      title: 'Booking/Widget',
      name: 'Default',
      componentPath: 'Booking/Widget',
      importPath: '/src/booking/widget.stories.ts',
      tags: ['booking', 'widget'],
      fileName: 'src/booking/widget.stories.ts',
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
  ];

  return {
    metadata: {
      auditTimestamp: '2026-05-22T00:00:00.000Z',
      storybookBaseUrl: 'https://storybook.example.com',
      storybookVersionMarker: 5,
    },
    coverage: {
      totalEntries: entries.length,
      withArgs: entries.length,
      withArgTypes: entries.length,
      docsEntries: 0,
      withTags: entries.length,
      withImportPath: entries.length,
      argsCoverage: 1,
      argTypesCoverage: 1,
      docsCoverage: 0,
      tagCoverage: 1,
      importPathCoverage: 1,
    },
    entries,
    components: [
      {
        componentPath: 'Booking/Widget',
        title: 'Booking/Widget',
        storyIds: ['booking-widget--default'],
        docsIds: [],
        tags: ['booking', 'widget'],
        importPaths: ['/src/booking/widget.stories.ts'],
        fileNames: ['src/booking/widget.stories.ts'],
        hasDocsEntry: true,
      },
    ],
  };
}

function makeFoundationCatalog(): CanonicalStorybookCatalog {
  const entries = [
    {
      id: 'core-design-tokens-colour--default',
      type: 'story' as const,
      title: 'Core/Design Tokens/Colour',
      name: 'Default',
      componentPath: 'Core/Design Tokens/Colour',
      importPath: '/src/design-tokens/colour.stories.ts',
      tags: ['design-tokens', 'colour', 'theme'],
      fileName: 'src/design-tokens/colour.stories.ts',
      hasStructuredArgs: false,
      hasStructuredArgTypes: false,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
    {
      id: 'core-typography-foundation--docs',
      type: 'docs' as const,
      title: 'Core/Typography Foundation',
      name: 'Docs',
      componentPath: 'Core/Typography Foundation',
      importPath: '/src/foundation/typography.docs.mdx',
      tags: ['typography', 'font'],
      fileName: 'src/foundation/typography.docs.mdx',
      hasStructuredArgs: false,
      hasStructuredArgTypes: false,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'medium' as const,
    },
    {
      id: 'core-base-styles--docs',
      type: 'docs' as const,
      title: 'Core/Base Styles',
      name: 'Docs',
      componentPath: 'Core/Base Styles',
      importPath: '/src/styles/global/base-styles.docs.mdx',
      tags: ['base', 'global', 'styles'],
      fileName: 'src/styles/global/base-styles.docs.mdx',
      hasStructuredArgs: false,
      hasStructuredArgTypes: false,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
    {
      id: 'forms-button--primary',
      type: 'story' as const,
      title: 'Forms/Button',
      name: 'Primary',
      componentPath: 'Forms/Button',
      importPath: '/src/forms/button.stories.ts',
      tags: ['forms', 'action'],
      fileName: 'src/forms/button.stories.ts',
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json', 'stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'high' as const,
    },
    {
      id: 'forms-button-theme--docs',
      type: 'docs' as const,
      title: 'Forms/Button Theme',
      name: 'Theme Guidance',
      componentPath: 'Forms/Button',
      importPath: '/src/forms/theme/button-theme.docs.mdx',
      tags: ['theme', 'styles'],
      fileName: 'src/forms/theme/button-theme.docs.mdx',
      hasStructuredArgs: false,
      hasStructuredArgTypes: false,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'medium' as const,
    },
    {
      id: 'forms-button-global-styles--docs',
      type: 'docs' as const,
      title: 'Forms/Button Global Styles',
      name: 'Global Styles',
      componentPath: 'Forms/Button',
      importPath: '/src/forms/styles/button-global.docs.mdx',
      tags: ['global', 'base', 'styles'],
      fileName: 'src/forms/styles/button-global.docs.mdx',
      hasStructuredArgs: false,
      hasStructuredArgTypes: false,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['stories.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'medium' as const,
    },
    {
      id: 'forms-button-spacing--docs',
      type: 'docs' as const,
      title: 'Forms/Button Spacing',
      name: 'Spacing',
      componentPath: 'Forms/Button',
      importPath: '/src/forms/styles/button-spacing.docs.mdx',
      tags: ['spacing', 'gap'],
      fileName: 'src/forms/styles/button-spacing.docs.mdx',
      hasStructuredArgs: false,
      hasStructuredArgTypes: false,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'medium' as const,
    },
    {
      id: 'forms-button-colour-tokens--docs',
      type: 'docs' as const,
      title: 'Forms/Button Colour Tokens',
      name: 'Colour Tokens',
      componentPath: 'Forms/Button',
      importPath: '/src/forms/styles/button-colour-tokens.docs.mdx',
      tags: ['colour', 'tokens'],
      fileName: 'src/forms/styles/button-colour-tokens.docs.mdx',
      hasStructuredArgs: false,
      hasStructuredArgTypes: false,
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json'] as const,
      extractionNotes: [],
      sourceConfidence: 'medium' as const,
    },
  ];

  return {
    metadata: {
      auditTimestamp: '2026-05-22T00:00:00.000Z',
      storybookBaseUrl: 'https://storybook.example.com',
      storybookVersionMarker: 5,
    },
    coverage: {
      totalEntries: entries.length,
      withArgs: 1,
      withArgTypes: 1,
      docsEntries: 5,
      withTags: entries.length,
      withImportPath: entries.length,
      argsCoverage: 1 / entries.length,
      argTypesCoverage: 1 / entries.length,
      docsCoverage: 5 / entries.length,
      tagCoverage: 1,
      importPathCoverage: 1,
    },
    entries,
    components: [
      {
        componentPath: 'Forms/Button',
        title: 'Forms/Button',
        storyIds: ['forms-button--primary'],
        docsIds: [
          'forms-button-theme--docs',
          'forms-button-global-styles--docs',
          'forms-button-spacing--docs',
        ],
        tags: ['forms', 'action', 'theme', 'styles', 'global', 'spacing', 'gap'],
        importPaths: ['/src/forms/button.stories.ts'],
        fileNames: ['src/forms/button.stories.ts'],
        hasDocsEntry: true,
      },
      {
        componentPath: 'Core/Design Tokens/Colour',
        title: 'Core/Design Tokens/Colour',
        storyIds: ['core-design-tokens-colour--default'],
        docsIds: [],
        tags: ['design-tokens', 'colour', 'theme'],
        importPaths: ['/src/design-tokens/colour.stories.ts'],
        fileNames: ['src/design-tokens/colour.stories.ts'],
        hasDocsEntry: true,
      },
      {
        componentPath: 'Core/Typography Foundation',
        title: 'Core/Typography Foundation',
        storyIds: [],
        docsIds: ['core-typography-foundation--docs'],
        tags: ['typography', 'font'],
        importPaths: ['/src/foundation/typography.docs.mdx'],
        fileNames: ['src/foundation/typography.docs.mdx'],
        hasDocsEntry: true,
      },
      {
        componentPath: 'Core/Base Styles',
        title: 'Core/Base Styles',
        storyIds: [],
        docsIds: ['core-base-styles--docs'],
        tags: ['base', 'global', 'styles'],
        importPaths: ['/src/styles/global/base-styles.docs.mdx'],
        fileNames: ['src/styles/global/base-styles.docs.mdx'],
        hasDocsEntry: true,
      },
    ],
  };
}

function makeLargeFoundationCatalogForSpecializedLimitRegression(): CanonicalStorybookCatalog {
  const tokenEntries = Array.from({ length: 60 }, (_, index) => ({
    id: `foundation-token-${index}--docs`,
    type: 'docs' as const,
    title: `Foundations/Tokens/${index}`,
    name: 'Docs',
    componentPath: `Foundations/Tokens/${index}`,
    importPath: `/src/foundation/tokens/token-${index}.docs.mdx`,
    tags: ['tokens', 'foundation'],
    fileName: `src/foundation/tokens/token-${index}.docs.mdx`,
    hasStructuredArgs: false,
    hasStructuredArgTypes: false,
    hasDocsEntry: true,
    hasStructuredDocsBody: false,
    sourceEndpoints: ['index.json'] as const,
    extractionNotes: [],
    sourceConfidence: 'medium' as const,
  }));

  const themeEntry = {
    id: 'foundation-theme-guidance--docs',
    type: 'docs' as const,
    title: 'Foundations/Theme Guidance',
    name: 'Theme',
    componentPath: 'Foundations/Theme Guidance',
    importPath: '/src/foundation/theme/theme-guidance.docs.mdx',
    tags: ['theme', 'foundation'],
    fileName: 'src/foundation/theme/theme-guidance.docs.mdx',
    hasStructuredArgs: false,
    hasStructuredArgTypes: false,
    hasDocsEntry: true,
    hasStructuredDocsBody: false,
    sourceEndpoints: ['index.json'] as const,
    extractionNotes: [],
    sourceConfidence: 'medium' as const,
  };

  const entries = [...tokenEntries, themeEntry];

  return {
    metadata: {
      auditTimestamp: '2026-05-22T00:00:00.000Z',
      storybookBaseUrl: 'https://storybook.example.com',
      storybookVersionMarker: 5,
    },
    coverage: {
      totalEntries: entries.length,
      withArgs: 0,
      withArgTypes: 0,
      docsEntries: entries.length,
      withTags: entries.length,
      withImportPath: entries.length,
      argsCoverage: 0,
      argTypesCoverage: 0,
      docsCoverage: 1,
      tagCoverage: 1,
      importPathCoverage: 1,
    },
    entries,
    components: [],
  };
}

describe('tool handlers', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    __resetMetadataCatalogCacheForTests();
    delete process.env.STORYBOOK_METADATA_CACHE_TTL_MS;
  });

  it('returns INVALID_INPUT for unknown tools', async () => {
    const result = await callToolHandler(makeRequest('does_not_exist'));
    expect(result.isError).toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('INVALID_INPUT');
  });

  it('registers get_component_docs tool', () => {
    const result = listToolsHandler();
    const names = result.tools.map((tool) => tool.name);
    expect(names).toContain('get_component_docs');
  });

  it('registers recommend_component tool', () => {
    const result = listToolsHandler();
    const names = result.tools.map((tool) => tool.name);
    expect(names).toContain('recommend_component');
  });

  it('registers create_component_recommendation_matrix tool', () => {
    const result = listToolsHandler();
    const names = result.tools.map((tool) => tool.name);
    expect(names).toContain('create_component_recommendation_matrix');
  });

  it('registers refresh_metadata_cache tool', () => {
    const result = listToolsHandler();
    const names = result.tools.map((tool) => tool.name);
    expect(names).toContain('refresh_metadata_cache');
  });

  it('registers discover_foundation_entries tool', () => {
    const result = listToolsHandler();
    const names = result.tools.map((tool) => tool.name);
    expect(names).toContain('discover_foundation_entries');
  });

  it('registers specialized foundation guidance tools', () => {
    const result = listToolsHandler();
    const names = result.tools.map((tool) => tool.name);
    expect(names).toContain('get_design_tokens');
    expect(names).toContain('get_color_palette');
    expect(names).toContain('get_typography_guidance');
    expect(names).toContain('get_spacing_guidance');
    expect(names).toContain('get_base_style_guidance');
    expect(names).toContain('get_theme_usage_examples');
  });

  it('registers get_component_style_dependencies tool', () => {
    const result = listToolsHandler();
    const names = result.tools.map((tool) => tool.name);
    expect(names).toContain('get_component_style_dependencies');
  });

  it('registers get_catalog_quality_report tool', () => {
    const result = listToolsHandler();
    const names = result.tools.map((tool) => tool.name);
    expect(names).toContain('get_catalog_quality_report');
  });

  it('loads metadata on cache miss then reuses it on cache hit', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValue({
      ok: true,
      value: makeCatalog(2),
    });

    await callToolHandler(makeRequest('list_components'));
    await callToolHandler(
      makeRequest('search_components', {
        query: 'component',
      }),
    );

    expect(mockedLoadStorybookMetadataCatalog).toHaveBeenCalledTimes(1);
  });

  it('reloads metadata after TTL expiry', async () => {
    vi.useFakeTimers();
    process.env.STORYBOOK_METADATA_CACHE_TTL_MS = '1000';

    try {
      mockedLoadStorybookMetadataCatalog
        .mockResolvedValueOnce({ ok: true, value: makeCatalog(1) })
        .mockResolvedValueOnce({ ok: true, value: makeCatalog(1) });

      vi.setSystemTime(new Date('2026-05-21T00:00:00.000Z'));
      await callToolHandler(makeRequest('list_components'));

      vi.setSystemTime(new Date('2026-05-21T00:00:02.000Z'));
      await callToolHandler(makeRequest('list_components'));

      expect(mockedLoadStorybookMetadataCatalog).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('warns and falls back when STORYBOOK_METADATA_CACHE_TTL_MS is invalid', async () => {
    process.env.STORYBOOK_METADATA_CACHE_TTL_MS = '1000.5';
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
        ok: true,
        value: makeCatalog(1),
      });

      const result = await callToolHandler(makeRequest('list_components'));
      expect(result.isError).not.toBe(true);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Invalid STORYBOOK_METADATA_CACHE_TTL_MS value: 1000.5'),
      );
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('keeps cache in process memory only', async () => {
    mockedLoadStorybookMetadataCatalog
      .mockResolvedValueOnce({ ok: true, value: makeCatalog(1) })
      .mockResolvedValueOnce({ ok: true, value: makeCatalog(1) });

    await callToolHandler(makeRequest('list_components'));
    __resetMetadataCatalogCacheForTests();
    await callToolHandler(makeRequest('list_components'));

    expect(mockedLoadStorybookMetadataCatalog).toHaveBeenCalledTimes(2);
  });

  it('refresh_metadata_cache forces metadata reload', async () => {
    mockedLoadStorybookMetadataCatalog
      .mockResolvedValueOnce({ ok: true, value: makeCatalog(1) })
      .mockResolvedValueOnce({ ok: true, value: makeCatalog(1) });

    await callToolHandler(makeRequest('list_components'));
    const refreshResult = await callToolHandler(makeRequest('refresh_metadata_cache'));

    expect(mockedLoadStorybookMetadataCatalog).toHaveBeenCalledTimes(2);
    expect(refreshResult.isError).not.toBe(true);

    const payload = JSON.parse(textFromToolResult(refreshResult));
    expect(payload.refreshed).toBe(true);
  });

  it('returns stale metadata when refresh fails and cache exists', async () => {
    mockedLoadStorybookMetadataCatalog
      .mockResolvedValueOnce({ ok: true, value: makeCatalog(1) })
      .mockResolvedValueOnce({
        ok: false,
        error: createErrorEnvelope(
          'ENDPOINT_UNAVAILABLE',
          'Storybook metadata endpoints are unavailable.',
        ),
      });

    await callToolHandler(makeRequest('list_components'));
    const staleResult = await callToolHandler(makeRequest('refresh_metadata_cache'));

    expect(staleResult.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(staleResult));
    expect(payload.stale).toBe(true);
    expect(payload.reason).toMatchObject({
      code: 'ENDPOINT_UNAVAILABLE',
    });
  });

  it('keeps existing MCP error behavior when metadata load fails with no cache', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: false,
      error: createErrorEnvelope(
        'ENDPOINT_UNAVAILABLE',
        'Storybook metadata endpoints are unavailable.',
      ),
    });

    const result = await callToolHandler(makeRequest('list_components'));

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload).toMatchObject({
      code: 'ENDPOINT_UNAVAILABLE',
      retryable: true,
    });
  });

  it('returns INVALID_INPUT when smoke_test receives arguments', async () => {
    const result = await callToolHandler(makeRequest('smoke_test', { unexpected: true }));
    expect(result.isError).toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload).toMatchObject({
      code: 'INVALID_INPUT',
      retryable: false,
    });
  });

  it('returns INVALID_INPUT when smoke_test receives primitive arguments', async () => {
    const malformedRequest = {
      method: 'tools/call',
      params: {
        name: 'smoke_test',
        arguments: 42,
      },
    } as unknown as CallToolRequest;

    const result = await callToolHandler(malformedRequest);
    expect(result.isError).toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload).toMatchObject({
      code: 'INVALID_INPUT',
      retryable: false,
    });
  });

  it('returns INVALID_INPUT when smoke_test receives array arguments', async () => {
    const malformedRequest = {
      method: 'tools/call',
      params: {
        name: 'smoke_test',
        arguments: [],
      },
    } as unknown as CallToolRequest;

    const result = await callToolHandler(malformedRequest);
    expect(result.isError).toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload).toMatchObject({
      code: 'INVALID_INPUT',
      retryable: false,
    });
  });

  it('returns list_components success payload', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(3),
    });

    const result = await callToolHandler(makeRequest('list_components'));
    expect(result.isError).not.toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.components).toHaveLength(3);
    expect(payload.components[0]).toMatchObject({
      id: 'Core/Component-0',
      title: 'Core/Component-0',
      componentPath: 'Core/Component-0',
      storyIds: ['component-0--default'],
      docsIds: ['component-0--docs'],
      tags: ['autodocs', 'form'],
      importPaths: ['/src/component-0.stories.ts'],
    });
  });

  it('applies list_components default limit of 50', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(60),
    });

    const result = await callToolHandler(makeRequest('list_components'));
    const payload = JSON.parse(textFromToolResult(result));

    expect(payload.meta.limit).toBe(50);
    expect(payload.meta.total).toBe(60);
    expect(payload.meta.returned).toBeLessThanOrEqual(50);
    expect(payload.meta.truncated).toBe(true);
  });

  it('includes truncation metadata when list_components result is truncated', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(5),
    });

    const result = await callToolHandler(makeRequest('list_components', { limit: 2 }));
    const payload = JSON.parse(textFromToolResult(result));

    expect(payload.components).toHaveLength(2);
    expect(payload.meta).toMatchObject({
      total: 5,
      returned: 2,
      truncated: true,
      omitted: 3,
    });
  });

  it('supports search_components by title/component path', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(4),
    });

    const result = await callToolHandler(
      makeRequest('search_components', {
        query: 'core/component-2',
      }),
    );
    const payload = JSON.parse(textFromToolResult(result));

    expect(payload.components).toHaveLength(1);
    expect(payload.components[0].componentPath).toBe('Core/Component-2');
  });

  it('supports search_components by tag', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(3),
    });

    const result = await callToolHandler(
      makeRequest('search_components', {
        query: 'layout',
      }),
    );
    const payload = JSON.parse(textFromToolResult(result));

    expect(payload.components.length).toBeGreaterThan(0);
    expect(
      payload.components.some((component: { tags: string[] }) => component.tags.includes('layout')),
    ).toBe(true);
  });

  it('supports search_components by story id or docs id', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(3),
    });

    const storyResult = await callToolHandler(
      makeRequest('search_components', {
        query: 'component-1--default',
      }),
    );
    const storyPayload = JSON.parse(textFromToolResult(storyResult));
    expect(storyPayload.components).toHaveLength(1);

    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(3),
    });
    const docsResult = await callToolHandler(
      makeRequest('search_components', {
        query: 'component-1--docs',
      }),
    );
    const docsPayload = JSON.parse(textFromToolResult(docsResult));
    expect(docsPayload.components).toHaveLength(1);
  });

  it('returns INVALID_INPUT for empty search query', async () => {
    const result = await callToolHandler(
      makeRequest('search_components', {
        query: '   ',
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('INVALID_INPUT');
  });

  it('returns empty non-error result when search has no matches', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(2),
    });

    const result = await callToolHandler(
      makeRequest('search_components', {
        query: 'does-not-exist',
      }),
    );
    expect(result.isError).not.toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.components).toEqual([]);
    expect(payload.meta).toMatchObject({
      total: 0,
      returned: 0,
      truncated: false,
      omitted: 0,
    });
  });

  it('maps metadata client errors to MCP tool errors', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: false,
      error: createErrorEnvelope('INVALID_INPUT', 'Storybook metadata configuration is invalid.'),
    });

    const result = await callToolHandler(makeRequest('list_components'));
    expect(result.isError).toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload).toMatchObject({
      code: 'INVALID_INPUT',
      message: 'Storybook metadata configuration is invalid.',
      retryable: false,
    });
  });

  it('returns get_component_docs success payload by component path/title', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeDocsCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('get_component_docs', {
        id: 'Navigation/NavMenu',
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.matched).toMatchObject({
      id: 'Navigation/NavMenu',
      matchType: 'componentPath',
    });
    expect(payload.component).toMatchObject({
      componentPath: 'Navigation/NavMenu',
      storyIds: ['navigation-navmenu--default', 'navigation-navmenu--compact'],
      docsIds: ['navigation-navmenu--docs'],
    });
  });

  it('returns get_component_docs success payload by story id', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeDocsCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('get_component_docs', {
        id: 'navigation-navmenu--default',
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.matched).toMatchObject({
      id: 'navigation-navmenu--default',
      matchType: 'storyId',
    });
    expect(payload.component.componentPath).toBe('Navigation/NavMenu');
  });

  it('returns get_component_docs success payload by docs id', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeDocsCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('get_component_docs', {
        id: 'navigation-navmenu--docs',
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.matched).toMatchObject({
      id: 'navigation-navmenu--docs',
      matchType: 'docsId',
    });
  });

  it('includes story/example inventory in get_component_docs response', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeDocsCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('get_component_docs', {
        id: 'Navigation/NavMenu',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.examples).toHaveLength(2);
    expect(payload.examples[0]).toMatchObject({
      id: 'navigation-navmenu--default',
      name: 'Default',
      type: 'story',
    });
  });

  it('includes docs and args availability flags in get_component_docs response', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeDocsCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('get_component_docs', {
        id: 'Navigation/NavMenu',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.docsAvailability).toMatchObject({
      hasDocsEntry: true,
      hasStructuredDocsBody: false,
    });
    expect(payload.argsAvailability).toMatchObject({
      hasStructuredArgs: true,
      hasStructuredArgTypes: true,
    });
  });

  it('returns INVALID_INPUT for missing or empty get_component_docs id', async () => {
    const missingResult = await callToolHandler(makeRequest('get_component_docs'));
    expect(missingResult.isError).toBe(true);
    const missingPayload = JSON.parse(textFromToolResult(missingResult));
    expect(missingPayload.code).toBe('INVALID_INPUT');

    const emptyResult = await callToolHandler(
      makeRequest('get_component_docs', {
        id: '   ',
      }),
    );
    expect(emptyResult.isError).toBe(true);
    const emptyPayload = JSON.parse(textFromToolResult(emptyResult));
    expect(emptyPayload.code).toBe('INVALID_INPUT');
  });

  it('returns MCP error for unknown get_component_docs id', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeDocsCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('get_component_docs', {
        id: 'unknown-component',
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('NO_RESULTS');
  });

  it('maps metadata client errors in get_component_docs', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: false,
      error: createErrorEnvelope(
        'ENDPOINT_UNAVAILABLE',
        'Storybook metadata endpoints are unavailable.',
      ),
    });

    const result = await callToolHandler(
      makeRequest('get_component_docs', {
        id: 'Navigation/NavMenu',
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload).toMatchObject({
      code: 'ENDPOINT_UNAVAILABLE',
      retryable: true,
    });
  });

  it('does not include raw Storybook payloads in discovery tool outputs', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValue({
      ok: true,
      value: makeCatalog(3),
    });

    const listResult = await callToolHandler(makeRequest('list_components'));
    const searchResult = await callToolHandler(
      makeRequest('search_components', {
        query: 'component',
      }),
    );

    const listText = textFromToolResult(listResult);
    const searchText = textFromToolResult(searchResult);

    expect(listText).not.toContain('"entries":{');
    expect(listText).not.toContain('"stories":');
    expect(searchText).not.toContain('"entries":{');
    expect(searchText).not.toContain('"stories":');
  });

  it('does not include raw Storybook payloads or iframe html in get_component_docs output', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeDocsCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('get_component_docs', {
        id: 'Navigation/NavMenu',
      }),
    );

    const text = textFromToolResult(result);
    expect(text).not.toContain('"entries":{');
    expect(text).not.toContain('"stories":');
    expect(text).not.toContain('<iframe');
    expect(text).not.toContain('<html');
  });

  it('returns a mixed recommendation matrix with shared recommendation fields and summary counts', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('create_component_recommendation_matrix', {
        title: '  UI alignment report  ',
        uiNeeds: [
          'Forms/TextInput',
          'passenger selector',
          'counter widget',
          '3d carousel timeline quantum board',
        ],
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload).toMatchObject({
      title: 'UI alignment report',
      summary: {
        totalUiNeeds: 4,
        directComponentMatches: 1,
        compositionLikely: 1,
        partialMatches: 1,
        gapCandidates: 1,
        noMatches: 1,
        strongMatches: 1,
        possibleMatches: 2,
      },
      meta: {
        processedUiNeeds: 4,
        originalUiNeeds: 4,
      },
    });
    expect(payload.rows.map((row: { uiNeed: string }) => row.uiNeed)).toEqual([
      'Forms/TextInput',
      'passenger selector',
      'counter widget',
      '3d carousel timeline quantum board',
    ]);

    expect(payload.rows[0]).toMatchObject({
      uiNeed: 'Forms/TextInput',
      resultType: 'matches_found',
      recommendation: {
        componentPath: 'Forms/TextInput',
        confidence: 'strong_match',
        matchType: 'direct_component',
      },
    });
    expect(Array.isArray(payload.rows[0].recommendation.evidence)).toBe(true);
    expect(payload.rows[0].recommendation.evidence.length).toBeGreaterThan(0);
    expect(Array.isArray(payload.rows[0].recommendation.reasons)).toBe(true);

    expect(payload.rows[1]).toMatchObject({
      uiNeed: 'passenger selector',
      resultType: 'matches_found',
      recommendation: {
        componentPath: 'Forms/IncrementStepper',
        matchType: 'composition_likely',
      },
    });

    expect(payload.rows[2]).toMatchObject({
      uiNeed: 'counter widget',
      resultType: 'matches_found',
      recommendation: {
        componentPath: 'Forms/IncrementStepper',
        matchType: 'partial_match',
        confidence: 'possible_match',
        gapCandidate: true,
        gapReviewGuidance:
          'Partial metadata match only. Review the Storybook catalog manually before treating this as a confirmed gap.',
      },
    });

    expect(payload.rows[3]).toMatchObject({
      uiNeed: '3d carousel timeline quantum board',
      resultType: 'no_match',
      guidance: expect.any(String),
    });
  });

  it('validates the matrix minimum uiNeeds count', async () => {
    const result = await callToolHandler(
      makeRequest('create_component_recommendation_matrix', {
        uiNeeds: ['Forms/TextInput'],
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('INVALID_INPUT');
  });

  it('validates the matrix maximum uiNeeds count', async () => {
    const result = await callToolHandler(
      makeRequest('create_component_recommendation_matrix', {
        uiNeeds: Array.from({ length: 21 }, (_, index) => `Need ${index + 1}`),
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('INVALID_INPUT');
  });

  it('rejects non-array uiNeeds values', async () => {
    const result = await callToolHandler(
      makeRequest('create_component_recommendation_matrix', {
        uiNeeds: 'not-an-array',
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('INVALID_INPUT');
  });

  it('rejects non-string uiNeeds items', async () => {
    const result = await callToolHandler(
      makeRequest('create_component_recommendation_matrix', {
        uiNeeds: ['Forms/TextInput', 42],
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('INVALID_INPUT');
  });

  it('rejects empty or whitespace-only uiNeeds items', async () => {
    const result = await callToolHandler(
      makeRequest('create_component_recommendation_matrix', {
        uiNeeds: ['Forms/TextInput', '   '],
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('INVALID_INPUT');
  });

  it('trims uiNeeds items and deduplicates normalized duplicates while preserving order', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('create_component_recommendation_matrix', {
        title: '  Alignment summary  ',
        uiNeeds: [
          '  Forms/TextInput  ',
          'Forms/TextInput',
          ' passenger selector ',
          'passenger selector',
        ],
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.title).toBe('Alignment summary');
    expect(payload.rows.map((row: { uiNeed: string }) => row.uiNeed)).toEqual([
      'Forms/TextInput',
      'passenger selector',
    ]);
    expect(payload.meta).toMatchObject({
      processedUiNeeds: 2,
      originalUiNeeds: 4,
      dedupedCount: 2,
    });
  });

  it('includes stale metadata cache details on matrix responses', async () => {
    const nowSpy = vi.spyOn(Date, 'now');
    nowSpy.mockReturnValue(1_000);

    mockedLoadStorybookMetadataCatalog
      .mockResolvedValueOnce({
        ok: true,
        value: makeRecommendationCatalog(),
      })
      .mockResolvedValueOnce({
        ok: false,
        error: createErrorEnvelope(
          'ENDPOINT_UNAVAILABLE',
          'Storybook metadata endpoints are unavailable.',
        ),
      });

    process.env.STORYBOOK_METADATA_CACHE_TTL_MS = '5';

    await callToolHandler(
      makeRequest('create_component_recommendation_matrix', {
        uiNeeds: ['Forms/TextInput', 'passenger selector'],
      }),
    );

    nowSpy.mockReturnValue(1_100);

    const staleResult = await callToolHandler(
      makeRequest('create_component_recommendation_matrix', {
        uiNeeds: ['Forms/TextInput', 'passenger selector'],
      }),
    );

    expect(staleResult.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(staleResult));
    expect(payload.meta.metadataCache).toMatchObject({
      stale: true,
      cacheScope: 'process',
      staleReason: {
        code: 'ENDPOINT_UNAVAILABLE',
      },
    });

    nowSpy.mockRestore();
  });

  it('returns recommend_component strong match by component path/title', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'Forms/TextInput',
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.recommendations[0]).toMatchObject({
      componentPath: 'Forms/TextInput',
      confidence: 'strong_match',
      matchType: 'direct_component',
    });
    expect(Array.isArray(payload.recommendations[0].evidence)).toBe(true);
    expect(payload.recommendations[0].evidence.length).toBeGreaterThan(0);
    expect(typeof payload.recommendations[0].evidence[0].kind).toBe('string');
    const evidenceKinds = payload.recommendations[0].evidence.map(
      (item: { kind: string }) => item.kind,
    );
    expect(evidenceKinds).toContain('docs_available');
    expect(evidenceKinds).toContain('examples_available');
    expect(Array.isArray(payload.recommendations[0].reasons)).toBe(true);
    expect(payload.recommendations[0].rationale).toBeTypeOf('string');
    expect(payload.recommendations[0].uxNotes).toBeTypeOf('string');
  });

  it('sorts storyIds and docsIds deterministically in recommend_component output', async () => {
    const catalog = makeRecommendationCatalog();
    const textInput = catalog.components.find(
      (component) => component.componentPath === 'Forms/TextInput',
    );
    if (!textInput) {
      throw new Error('Expected Forms/TextInput component fixture.');
    }

    textInput.storyIds = ['forms-textinput--with-validation', 'forms-textinput--default'];
    textInput.docsIds = ['forms-textinput--docs-b', 'forms-textinput--docs-a'];

    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: catalog,
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'Forms/TextInput',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.recommendations[0].storyIds).toEqual([
      'forms-textinput--default',
      'forms-textinput--with-validation',
    ]);
    expect(payload.recommendations[0].docsIds).toEqual([
      'forms-textinput--docs-a',
      'forms-textinput--docs-b',
    ]);
  });

  it('marks direct match for primary cta button use case', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'primary cta button',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.recommendations[0]).toMatchObject({
      componentPath: 'Forms/Button',
      matchType: 'direct_component',
    });
  });

  it('returns recommend_component possible match by tag', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'top navigation area',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.recommendations.length).toBeGreaterThan(0);
    expect(payload.recommendations[0]).toMatchObject({
      componentPath: 'Shell/GlobalHeader',
      confidence: 'possible_match',
    });
  });

  it('returns recommend_component match by story/example name', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'with validation',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.recommendations[0].componentPath).toBe('Forms/TextInput');
    expect(payload.recommendations[0].reasons.join(' ')).toContain('Story/example');
    expect(
      payload.recommendations[0].evidence.some(
        (item: { kind?: string }) => item.kind === 'story_name_term_match',
      ),
    ).toBe(true);
  });

  it('improves recommend_component recall with curated alias terms', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'occupancy selector',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.resultType).toBe('matches_found');
    expect(payload.recommendations[0].componentPath).toBe('Forms/IncrementStepper');
    expect(
      payload.recommendations[0].evidence.some(
        (item: { kind?: string }) => item.kind === 'alias_term_match',
      ),
    ).toBe(true);
  });

  it('keeps direct metadata matches ahead of alias-only matches', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'trip date range',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.resultType).toBe('matches_found');
    expect(payload.recommendations[0].componentPath).toBe('Forms/DatePicker');

    const card = payload.recommendations.find(
      (candidate: { componentPath?: string }) => candidate.componentPath === 'Layout/Card',
    );
    expect(card).toBeDefined();
    expect(card.score).toBeLessThan(payload.recommendations[0].score);
  });

  it('returns recommend_component no-match response without external library names', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: '3d carousel timeline quantum board',
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.recommendations).toEqual([]);
    expect(payload.resultType).toBe('no_match');
    expect(payload.meta.noMatch).toBe(true);

    const text = textFromToolResult(result).toLowerCase();
    expect(text).not.toContain('material ui');
    expect(text).not.toContain('primevue');
    expect(text).not.toContain('bootstrap');
  });

  it('marks passenger selector as composition_likely with composition hints', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'passenger selector',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.recommendations[0]).toMatchObject({
      componentPath: 'Forms/IncrementStepper',
      matchType: 'composition_likely',
    });
    const hints = payload.recommendations[0].compositionHints;
    const hasHints = Array.isArray(hints) && hints.length > 0;
    const rationale = String(payload.recommendations[0].rationale ?? '').toLowerCase();
    expect(hasHints || rationale.includes('composite')).toBe(true);
  });

  it('marks package listing card as composition_likely or partial_match', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'package listing card',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.recommendations[0].componentPath).toBe('Layout/Card');
    expect(['composition_likely', 'partial_match']).toContain(payload.recommendations[0].matchType);
  });

  it('keeps no-match responses compact with clear guidance', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'quantum itinerary hologram builder',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.resultType).toBe('no_match');
    expect(String(payload.guidance).length).toBeLessThan(180);
  });

  it('includes implementation note and avoids invented components or external libraries', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'travel date range selector',
      }),
    );

    const text = textFromToolResult(result);
    const payload = JSON.parse(text);

    expect(payload.recommendations[0].componentPath).toBe('Forms/DatePicker');
    expect(payload.recommendations[0].implementationNote).toBeTypeOf('string');
    expect(text.toLowerCase()).not.toContain('material ui');
    expect(text.toLowerCase()).not.toContain('primevue');
    expect(text.toLowerCase()).not.toContain('bootstrap');
    expect(text.toLowerCase()).not.toContain('tailwind ui');
  });

  it('marks low-confidence recommend_component results as possible_match', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'navigation',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.recommendations[0].confidence).toBe('possible_match');
  });

  it('flags weak partial matches as gap candidates with fixed review guidance', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'counter widget',
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.resultType).toBe('matches_found');
    expect(payload.recommendations[0]).toMatchObject({
      componentPath: 'Forms/IncrementStepper',
      matchType: 'partial_match',
      confidence: 'possible_match',
      gapCandidate: true,
      gapReviewGuidance:
        'Partial metadata match only. Review the Storybook catalog manually before treating this as a confirmed gap.',
    });
    expect(Array.isArray(payload.recommendations[0].evidence)).toBe(true);
    expect(payload.recommendations[0].evidence.length).toBeGreaterThan(0);
  });

  it('does not set gapCandidate at or above the configured threshold', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeGapThresholdCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'alpha zx',
        limit: 1,
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.recommendations[0]).toMatchObject({
      componentPath: 'Panels/AlphaControl',
      confidence: 'possible_match',
      matchType: 'partial_match',
      score: 50,
    });
    expect(payload.recommendations[0]).not.toHaveProperty('gapCandidate');
    expect(payload.recommendations[0]).not.toHaveProperty('gapReviewGuidance');
  });

  it('keeps no_match responses free of gapCandidate fields', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: '3d holographic itinerary matrix',
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.resultType).toBe('no_match');
    expect(payload.recommendations).toEqual([]);
    expect(textFromToolResult(result)).not.toContain('gapCandidate');
  });

  it('includes stale metadata cache details on gap-candidate recommendation responses', async () => {
    const nowSpy = vi.spyOn(Date, 'now');
    nowSpy.mockReturnValue(1_000);

    mockedLoadStorybookMetadataCatalog
      .mockResolvedValueOnce({
        ok: true,
        value: makeRecommendationCatalog(),
      })
      .mockResolvedValueOnce({
        ok: false,
        error: createErrorEnvelope(
          'ENDPOINT_UNAVAILABLE',
          'Storybook metadata endpoints are unavailable.',
        ),
      });

    process.env.STORYBOOK_METADATA_CACHE_TTL_MS = '5';

    await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'counter widget',
      }),
    );

    nowSpy.mockReturnValue(1_100);

    const staleResult = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'counter widget',
      }),
    );

    expect(staleResult.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(staleResult));
    expect(payload.recommendations[0].gapCandidate).toBe(true);
    expect(payload.meta.metadataCache).toMatchObject({
      stale: true,
      cacheScope: 'process',
      staleReason: {
        code: 'ENDPOINT_UNAVAILABLE',
      },
    });

    nowSpy.mockRestore();
  });

  it('returns INVALID_INPUT for missing or empty recommend_component useCase', async () => {
    const missingResult = await callToolHandler(makeRequest('recommend_component'));
    expect(missingResult.isError).toBe(true);
    const missingPayload = JSON.parse(textFromToolResult(missingResult));
    expect(missingPayload.code).toBe('INVALID_INPUT');

    const emptyResult = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: '  ',
      }),
    );
    expect(emptyResult.isError).toBe(true);
    const emptyPayload = JSON.parse(textFromToolResult(emptyResult));
    expect(emptyPayload.code).toBe('INVALID_INPUT');
  });

  it('returns INVALID_INPUT for invalid recommend_component limit', async () => {
    const overMaxResult = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'navigation',
        limit: 11,
      }),
    );
    expect(overMaxResult.isError).toBe(true);
    const overMaxPayload = JSON.parse(textFromToolResult(overMaxResult));
    expect(overMaxPayload.code).toBe('INVALID_INPUT');

    const nonIntegerResult = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'navigation',
        limit: 2.5,
      }),
    );
    expect(nonIntegerResult.isError).toBe(true);
    const nonIntegerPayload = JSON.parse(textFromToolResult(nonIntegerResult));
    expect(nonIntegerPayload.code).toBe('INVALID_INPUT');
  });

  it('maps metadata client errors in recommend_component', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: false,
      error: createErrorEnvelope(
        'ENDPOINT_UNAVAILABLE',
        'Storybook metadata endpoints are unavailable.',
      ),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'navigation',
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload).toMatchObject({
      code: 'ENDPOINT_UNAVAILABLE',
      retryable: true,
    });
  });

  it('does not include raw Storybook payloads or iframe html in recommend_component output', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeRecommendationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('recommend_component', {
        useCase: 'navigation',
      }),
    );

    const text = textFromToolResult(result);
    expect(text).not.toContain('"entries":{');
    expect(text).not.toContain('"stories":');
    expect(text).not.toContain('<iframe');
    expect(text).not.toContain('<html');
  });

  it('applies discover_foundation_entries default limit of 50', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(80),
    });

    const result = await callToolHandler(makeRequest('discover_foundation_entries'));
    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));

    expect(payload.meta.limit).toBe(50);
    expect(payload.meta.returned).toBeLessThanOrEqual(50);
  });

  it('enforces discover_foundation_entries max limit of 50', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeCatalog(80),
    });

    const result = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        limit: 50,
      }),
    );
    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));

    expect(payload.meta.limit).toBe(50);
  });

  it('returns INVALID_INPUT for invalid discover_foundation_entries limit', async () => {
    const result = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        limit: 51,
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('INVALID_INPUT');
  });

  it('returns INVALID_INPUT for invalid discover_foundation_entries category', async () => {
    const result = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        category: 'layout',
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('INVALID_INPUT');
  });

  it('supports discover_foundation_entries category-only search', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        category: 'tokens',
      }),
    );
    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));

    expect(payload.resultType).toBe('foundations_found');
    expect(payload.entries.length).toBeGreaterThan(0);
    expect(
      payload.entries.every((entry: { category: string }) => entry.category === 'tokens'),
    ).toBe(true);
  });

  it('does not leak unknown/unavailable entries in default or query-only discovery', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeNonFoundationCatalog(),
    });

    const defaultResult = await callToolHandler(makeRequest('discover_foundation_entries'));
    expect(defaultResult.isError).not.toBe(true);
    const defaultPayload = JSON.parse(textFromToolResult(defaultResult));
    expect(defaultPayload.resultType).toBe('not_found');
    expect(defaultPayload.entries).toEqual([]);

    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeNonFoundationCatalog(),
    });

    const queryResult = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        query: 'widget',
      }),
    );
    expect(queryResult.isError).not.toBe(true);
    const queryPayload = JSON.parse(textFromToolResult(queryResult));
    expect(queryPayload.resultType).toBe('not_found');
    expect(queryPayload.entries).toEqual([]);
  });

  it('prioritizes token classification over color for design-token colour entries', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        query: 'core-design-tokens-colour--default',
      }),
    );
    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));

    const tokenEntry = payload.entries.find(
      (entry: { id: string }) => entry.id === 'core-design-tokens-colour--default',
    );
    expect(tokenEntry).toBeDefined();
    expect(tokenEntry.category).toBe('tokens');
  });

  it('supports discover_foundation_entries query-only search', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        query: 'typography',
      }),
    );
    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));

    expect(payload.resultType).toBe('foundations_found');
    expect(
      payload.entries.some(
        (entry: { id: string }) => entry.id === 'core-typography-foundation--docs',
      ),
    ).toBe(true);
  });

  it('uses discover_foundation_entries category + query AND semantics', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        category: 'theme',
        query: 'button',
      }),
    );
    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));

    expect(payload.resultType).toBe('foundations_found');
    expect(payload.entries).toHaveLength(1);
    expect(payload.entries[0]).toMatchObject({
      id: 'forms-button-theme--docs',
      category: 'theme',
    });
  });

  it('trims discover_foundation_entries query and treats whitespace as absent', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const trimmedResult = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        query: '  typography  ',
      }),
    );
    const trimmedPayload = JSON.parse(textFromToolResult(trimmedResult));

    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });
    const blankResult = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        query: '   ',
      }),
    );
    const blankPayload = JSON.parse(textFromToolResult(blankResult));

    expect(trimmedPayload.entries.length).toBeGreaterThan(0);
    expect(blankPayload.meta.totalCandidates).toBe(makeFoundationCatalog().entries.length);
  });

  it('returns discover_foundation_entries not_found when no entries match', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        category: 'elevation',
      }),
    );
    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));

    expect(payload.resultType).toBe('not_found');
    expect(payload.entries).toEqual([]);
  });

  it('returns get_design_tokens payload from specialized wrapper without requiring category input', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(makeRequest('get_design_tokens'));
    expect(result.isError).not.toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(['tokens_found', 'not_found']).toContain(payload.resultType);
    expect(Array.isArray(payload.tokens)).toBe(true);
    expect(typeof payload.unavailable).toBe('boolean');
    expect(payload.meta).toMatchObject({
      limit: expect.any(Number),
      returned: expect.any(Number),
      totalCandidates: expect.any(Number),
    });
  });

  it('returns INVALID_INPUT for malformed get_color_palette arguments', async () => {
    const result = await callToolHandler(
      makeRequest('get_color_palette', {
        query: 123,
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('INVALID_INPUT');
  });

  it('returns get_color_palette with explicit unavailable=true when no color guidance is found', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeNonFoundationCatalog(),
    });

    const result = await callToolHandler(makeRequest('get_color_palette'));
    expect(result.isError).not.toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.resultType).toBe('not_found');
    expect(payload.unavailable).toBe(true);
    expect(payload.colors).toEqual([]);
  });

  const specializedFoundationToolCases: Array<{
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

  for (const specialized of specializedFoundationToolCases) {
    it(`returns ${specialized.toolName} found payload with deterministic fields`, async () => {
      mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
        ok: true,
        value: makeFoundationCatalog(),
      });

      const result = await callToolHandler(makeRequest(specialized.toolName));
      expect(result.isError).not.toBe(true);

      const payload = JSON.parse(textFromToolResult(result));
      expect(payload.resultType).toBe(specialized.foundResultType);
      expect(Array.isArray(payload[specialized.fieldName])).toBe(true);
      expect(payload[specialized.fieldName].length).toBeGreaterThan(0);
      expect(payload.unavailable).toBe(false);
      expect(payload.meta).toMatchObject({
        limit: expect.any(Number),
        returned: expect.any(Number),
        totalCandidates: expect.any(Number),
      });
    });

    it(`returns ${specialized.toolName} not_found with unavailable=true when metadata has no foundation signals`, async () => {
      mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
        ok: true,
        value: makeNonFoundationCatalog(),
      });

      const result = await callToolHandler(makeRequest(specialized.toolName));
      expect(result.isError).not.toBe(true);

      const payload = JSON.parse(textFromToolResult(result));
      expect(payload.resultType).toBe('not_found');
      expect(payload.unavailable).toBe(true);
      expect(payload[specialized.fieldName]).toEqual([]);
    });

    it(`returns INVALID_INPUT for malformed ${specialized.toolName} arguments`, async () => {
      const result = await callToolHandler(
        makeRequest(specialized.toolName, {
          query: 123,
        }),
      );

      expect(result.isError).toBe(true);
      const payload = JSON.parse(textFromToolResult(result));
      expect(payload.code).toBe('INVALID_INPUT');
    });
  }

  it('includes color-token overlap entries in get_color_palette results', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(makeRequest('get_color_palette'));
    expect(result.isError).not.toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    const ids = payload.colors.map((entry: { id: string }) => entry.id);
    expect(ids).toContain('core-design-tokens-colour--default');
  });

  it('does not drop late-category entries in specialized tools when token entries exceed default limit', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeLargeFoundationCatalogForSpecializedLimitRegression(),
    });

    const result = await callToolHandler(makeRequest('get_theme_usage_examples'));
    expect(result.isError).not.toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.resultType).toBe('guidance_found');
    const ids = payload.themes.map((entry: { id: string }) => entry.id);
    expect(ids).toContain('foundation-theme-guidance--docs');
  });

  it('includes evidence and sourceType in discover_foundation_entries output', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        query: 'design-tokens',
      }),
    );

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.entries[0].sourceType).toBeTypeOf('string');
    expect(Array.isArray(payload.entries[0].evidence)).toBe(true);
    expect(payload.entries[0].evidence.length).toBeGreaterThan(0);
    expect(typeof payload.entries[0].evidence[0].kind).toBe('string');
  });

  it('keeps evidence.detail values verbatim from structured metadata', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('discover_foundation_entries', {
        query: 'design-tokens',
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));

    const details = payload.entries
      .flatMap((entry: { evidence: Array<{ detail?: string }> }) => entry.evidence)
      .map((item: { detail?: string }) => item.detail)
      .filter((detail: string | undefined): detail is string => typeof detail === 'string');

    expect(details.some((detail: string) => detail.includes('Core/Design Tokens/Colour'))).toBe(
      true,
    );
    expect(
      details.some((detail: string) => detail.includes('/src/design-tokens/colour.stories.ts')),
    ).toBe(true);
  });

  it('does not invent discover_foundation_entries transcribed values', async () => {
    const catalog = makeFoundationCatalog();
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({ ok: true, value: catalog });

    const result = await callToolHandler(makeRequest('discover_foundation_entries'));
    const payload = JSON.parse(textFromToolResult(result));

    const validValues = new Set<string>();
    for (const entry of catalog.entries) {
      validValues.add(entry.id);
      validValues.add(entry.title);
      validValues.add(entry.name);
      for (const tag of entry.tags) {
        validValues.add(tag);
      }
      if (entry.importPath) {
        validValues.add(entry.importPath);
      }
      if (entry.fileName) {
        validValues.add(entry.fileName);
      }
    }

    for (const entry of payload.entries) {
      expect(validValues.has(entry.id)).toBe(true);
      expect(validValues.has(entry.title)).toBe(true);
      expect(validValues.has(entry.name)).toBe(true);
      for (const tag of entry.tags) {
        expect(validValues.has(tag)).toBe(true);
      }
      if (entry.importPath !== null) {
        expect(validValues.has(entry.importPath)).toBe(true);
      }
      if (entry.fileName !== null) {
        expect(validValues.has(entry.fileName)).toBe(true);
      }
    }
  });

  it('returns INVALID_INPUT when get_component_style_dependencies componentPath is missing/empty', async () => {
    const missing = await callToolHandler(makeRequest('get_component_style_dependencies'));
    const missingPayload = JSON.parse(textFromToolResult(missing));

    const empty = await callToolHandler(
      makeRequest('get_component_style_dependencies', {
        componentPath: '   ',
      }),
    );
    const emptyPayload = JSON.parse(textFromToolResult(empty));

    expect(missing.isError).toBe(true);
    expect(empty.isError).toBe(true);
    expect(missingPayload.code).toBe('INVALID_INPUT');
    expect(emptyPayload.code).toBe('INVALID_INPUT');
  });

  it('returns get_component_style_dependencies not_found for unknown componentPath', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('get_component_style_dependencies', {
        componentPath: 'Unknown/Component',
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.resultType).toBe('not_found');
    expect(payload.dependencies).toEqual([]);
  });

  it('returns metadata-based dependency hints for known component path', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('get_component_style_dependencies', {
        componentPath: 'Forms/Button',
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.resultType).toBe('dependency_hints_found');
    expect(payload.dependencies.length).toBeGreaterThan(0);
    expect(payload.dependencies[0].sourceType).toBeTypeOf('string');
    expect(Array.isArray(payload.dependencies[0].evidence)).toBe(true);
  });

  it('matches get_component_style_dependencies componentPath case-insensitively', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('get_component_style_dependencies', {
        componentPath: 'forms/button',
      }),
    );

    expect(result.isError).not.toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.resultType).toBe('dependency_hints_found');
    expect(payload.dependencies.length).toBeGreaterThan(0);
  });

  it('covers get_component_style_dependencies heuristic signal terms', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(
      makeRequest('get_component_style_dependencies', {
        componentPath: 'Forms/Button',
      }),
    );
    const payload = JSON.parse(textFromToolResult(result));
    const names = payload.dependencies
      .map((dependency: { name: string }) => dependency.name)
      .join(' ');

    expect(names.toLowerCase()).toContain('theme');
    expect(names.toLowerCase()).toContain('global');
    expect(names.toLowerCase()).toContain('spacing');

    const colourDependency = payload.dependencies.find(
      (dependency: { name: string }) => dependency.name === 'forms-button-colour-tokens--docs',
    );
    expect(colourDependency?.kind).toBe('token');
  });

  it('does not invent get_component_style_dependencies transcribed values', async () => {
    const catalog = makeFoundationCatalog();
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({ ok: true, value: catalog });

    const result = await callToolHandler(
      makeRequest('get_component_style_dependencies', {
        componentPath: 'Forms/Button',
      }),
    );
    const payload = JSON.parse(textFromToolResult(result));

    const validValues = new Set<string>();
    for (const entry of catalog.entries) {
      validValues.add(entry.id);
      validValues.add(entry.title);
      validValues.add(entry.name);
      for (const tag of entry.tags) {
        validValues.add(tag);
      }
      if (entry.importPath) {
        validValues.add(entry.importPath);
      }
      if (entry.fileName) {
        validValues.add(entry.fileName);
      }
    }

    for (const dependency of payload.dependencies) {
      expect(validValues.has(dependency.name)).toBe(true);
    }
  });

  it('includes stale metadata cache details on foundation tool responses', async () => {
    const nowSpy = vi.spyOn(Date, 'now');
    nowSpy.mockReturnValue(2_000);

    mockedLoadStorybookMetadataCatalog
      .mockResolvedValueOnce({
        ok: true,
        value: makeFoundationCatalog(),
      })
      .mockResolvedValueOnce({
        ok: false,
        error: createErrorEnvelope(
          'ENDPOINT_UNAVAILABLE',
          'Storybook metadata endpoints are unavailable.',
        ),
      });

    process.env.STORYBOOK_METADATA_CACHE_TTL_MS = '5';

    await callToolHandler(makeRequest('discover_foundation_entries'));

    nowSpy.mockReturnValue(2_100);

    const staleResult = await callToolHandler(makeRequest('discover_foundation_entries'));
    const payload = JSON.parse(textFromToolResult(staleResult));

    expect(payload.meta.metadataCache).toMatchObject({
      stale: true,
      cacheScope: 'process',
      staleReason: {
        code: 'ENDPOINT_UNAVAILABLE',
      },
    });

    nowSpy.mockRestore();
  });

  it('returns catalog quality report with stable summary and coverage fields', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(makeRequest('get_catalog_quality_report'));
    expect(result.isError).not.toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload).toMatchObject({
      resultType: 'quality_report',
      summary: {
        totalEntries: makeFoundationCatalog().entries.length,
        totalComponents: makeFoundationCatalog().components.length,
        storyEntries: expect.any(Number),
        docsEntries: expect.any(Number),
      },
      coverage: {
        tagsCoverage: expect.any(Number),
        importPathCoverage: expect.any(Number),
        docsCoverage: expect.any(Number),
        argsCoverage: expect.any(Number),
        argTypesCoverage: expect.any(Number),
      },
      foundationSignals: {
        totalFoundationEntries: expect.any(Number),
        byCategory: expect.any(Object),
      },
      limitations: expect.any(Array),
      guidance: expect.any(String),
      meta: {
        storybookBaseUrl: 'https://storybook.example.com',
        storybookVersionMarker: 5,
        auditTimestamp: '2026-05-22T00:00:00.000Z',
      },
    });

    expect(payload.foundationSignals.totalFoundationEntries).toBeGreaterThan(0);
    expect(payload.foundationSignals.byCategory.tokens).toBeGreaterThan(0);
    const countedFoundationEntries = Object.values(payload.foundationSignals.byCategory).reduce(
      (sum: number, count: unknown) => sum + Number(count),
      0,
    );
    expect(countedFoundationEntries).toBe(payload.foundationSignals.totalFoundationEntries);
  });

  it('accepts an empty object for get_catalog_quality_report arguments', async () => {
    mockedLoadStorybookMetadataCatalog.mockResolvedValueOnce({
      ok: true,
      value: makeFoundationCatalog(),
    });

    const result = await callToolHandler(makeRequest('get_catalog_quality_report', {}));
    expect(result.isError).not.toBe(true);

    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.resultType).toBe('quality_report');
  });

  it('returns INVALID_INPUT when get_catalog_quality_report receives arguments', async () => {
    const result = await callToolHandler(
      makeRequest('get_catalog_quality_report', {
        unexpected: true,
      }),
    );

    expect(result.isError).toBe(true);
    const payload = JSON.parse(textFromToolResult(result));
    expect(payload.code).toBe('INVALID_INPUT');
  });

  it('includes stale metadata cache details on catalog quality report responses', async () => {
    const nowSpy = vi.spyOn(Date, 'now');
    nowSpy.mockReturnValue(3_000);

    mockedLoadStorybookMetadataCatalog
      .mockResolvedValueOnce({
        ok: true,
        value: makeFoundationCatalog(),
      })
      .mockResolvedValueOnce({
        ok: false,
        error: createErrorEnvelope(
          'ENDPOINT_UNAVAILABLE',
          'Storybook metadata endpoints are unavailable.',
        ),
      });

    process.env.STORYBOOK_METADATA_CACHE_TTL_MS = '5';

    await callToolHandler(makeRequest('get_catalog_quality_report'));

    nowSpy.mockReturnValue(3_100);

    const staleResult = await callToolHandler(makeRequest('get_catalog_quality_report'));
    const payload = JSON.parse(textFromToolResult(staleResult));

    expect(payload.meta.metadataCache).toMatchObject({
      stale: true,
      cacheScope: 'process',
      staleReason: {
        code: 'ENDPOINT_UNAVAILABLE',
      },
    });

    nowSpy.mockRestore();
  });
});
