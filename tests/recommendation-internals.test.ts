import { describe, expect, it } from 'vitest';
import type { CanonicalStorybookCatalog } from '../src/compass-schema.js';
import {
  parseCreateComponentRecommendationMatrixArgs,
  parseRecommendComponentArgs,
} from '../src/recommendation/parsing.js';
import { buildComponentRecommendations } from '../src/recommendation/public-output.js';
import { buildRecommendationMatrixPayload } from '../src/recommendation/matrix.js';
import { makeContractCatalog } from './fixtures/catalog-fixtures.js';

describe('recommendation internal modules', () => {
  it('parses recommend args with default limit and rejects invalid values', () => {
    const ok = parseRecommendComponentArgs({ useCase: '  button  ' });
    expect(ok).toEqual({ ok: true, useCase: 'button', limit: 5 });

    const invalid = parseRecommendComponentArgs({ useCase: 'button', limit: 11 });
    expect(invalid.ok).toBe(false);
  });

  it('parses matrix args with normalization and dedupe metadata', () => {
    const parsed = parseCreateComponentRecommendationMatrixArgs({
      title: '  matrix  ',
      uiNeeds: ['  Core/Button ', 'Core/Button', 'navigation menu'],
    });

    expect(parsed).toEqual({
      ok: true,
      title: 'matrix',
      uiNeeds: ['Core/Button', 'navigation menu'],
      originalUiNeeds: 3,
      dedupedCount: 1,
    });
  });

  it('builds recommendation and matrix payloads from shared internals', () => {
    const catalog = makeContractCatalog();

    const recommendationResult = buildComponentRecommendations({
      catalog,
      useCase: 'Core/Button',
      limit: 1,
    });

    expect(recommendationResult.resultType).toBe('matches_found');
    expect(recommendationResult.recommendations[0]?.componentPath).toBe('Core/Button');

    const matrix = buildRecommendationMatrixPayload({
      uiNeeds: ['Core/Button', 'quantum itinerary hologram'],
      originalUiNeeds: 2,
      catalog,
    });

    expect(matrix.summary.totalUiNeeds).toBe(2);
    expect(matrix.rows[0]?.resultType).toBe('matches_found');
    expect(matrix.rows[1]?.resultType).toBe('no_match');
  });

  it('keeps direct metadata matches ahead of alias-only matches', () => {
    const catalog = {
      metadata: {
        auditTimestamp: '2026-05-21T00:00:00.000Z',
        storybookBaseUrl: 'https://storybook.example.com',
        storybookVersionMarker: 5,
      },
      coverage: {
        totalEntries: 2,
        withArgs: 0,
        withArgTypes: 0,
        docsEntries: 0,
        withTags: 0,
        withImportPath: 0,
        argsCoverage: 0,
        argTypesCoverage: 0,
        docsCoverage: 0,
        tagCoverage: 0,
        importPathCoverage: 0,
      },
      entries: [
        {
          id: 'cta-primary',
          type: 'story',
          title: 'Core/CTA',
          name: 'Default',
          componentPath: 'Core/CTA',
          importPath: '/src/cta.stories.ts',
          tags: ['cta'],
          fileName: 'src/cta.stories.ts',
          hasStructuredArgs: false,
          hasStructuredArgTypes: false,
          hasDocsEntry: false,
          hasStructuredDocsBody: false,
          sourceEndpoints: ['index.json'],
          extractionNotes: [],
          sourceConfidence: 'high',
        },
        {
          id: 'button-primary',
          type: 'story',
          title: 'Core/Button',
          name: 'Action',
          componentPath: 'Core/Button',
          importPath: '/src/button-action.stories.ts',
          tags: ['action'],
          fileName: 'src/button-action.stories.ts',
          hasStructuredArgs: false,
          hasStructuredArgTypes: false,
          hasDocsEntry: false,
          hasStructuredDocsBody: false,
          sourceEndpoints: ['index.json'],
          extractionNotes: [],
          sourceConfidence: 'high',
        },
      ],
      components: [
        {
          componentPath: 'Core/CTA',
          title: 'Core/CTA',
          storyIds: ['cta-primary'],
          docsIds: [],
          tags: ['cta'],
          importPaths: ['/src/cta.stories.ts'],
          fileNames: ['src/cta.stories.ts'],
          hasDocsEntry: false,
        },
        {
          componentPath: 'Core/Button',
          title: 'Core/Button',
          storyIds: ['button-primary'],
          docsIds: [],
          tags: ['action'],
          importPaths: ['/src/button-action.stories.ts'],
          fileNames: ['src/button-action.stories.ts'],
          hasDocsEntry: false,
        },
      ],
    } satisfies CanonicalStorybookCatalog;

    const result = buildComponentRecommendations({
      catalog,
      useCase: 'cta',
      limit: 2,
    });

    expect(result.resultType).toBe('matches_found');
    expect(result.recommendations.map((recommendation) => recommendation.componentPath)).toEqual([
      'Core/CTA',
      'Core/Button',
    ]);
    expect(result.recommendations[0]?.score ?? 0).toBeGreaterThan(
      result.recommendations[1]?.score ?? 0,
    );
  });
});
