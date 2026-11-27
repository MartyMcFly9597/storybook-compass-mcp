import { describe, expect, it } from 'vitest';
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
});
