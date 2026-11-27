import type {
  ComponentRecommendationMatrixMeta,
  ComponentRecommendationMatrixPayload,
  ComponentRecommendationMatrixRow,
  ComponentRecommendationMatrixSummary,
} from '../contracts/recommendation.js';
import { buildComponentRecommendations } from './public-output.js';
import type { RecommendationCatalog } from './types.js';

function withDedupedCount(
  meta: ComponentRecommendationMatrixMeta,
  dedupedCount?: number,
): ComponentRecommendationMatrixMeta {
  if (dedupedCount === undefined) {
    return meta;
  }

  return {
    ...meta,
    dedupedCount,
  };
}

/**
 * Builds matrix rows and summary counts for a batch of UI needs.
 */
export function buildRecommendationMatrixPayload(params: {
  title?: string;
  uiNeeds: string[];
  originalUiNeeds: number;
  dedupedCount?: number;
  catalog: RecommendationCatalog;
}): ComponentRecommendationMatrixPayload {
  const rows: ComponentRecommendationMatrixRow[] = [];
  const summary: ComponentRecommendationMatrixSummary = {
    totalUiNeeds: 0,
    directComponentMatches: 0,
    compositionLikely: 0,
    partialMatches: 0,
    gapCandidates: 0,
    noMatches: 0,
    strongMatches: 0,
    possibleMatches: 0,
  };

  for (const uiNeed of params.uiNeeds) {
    const recommendationResult = buildComponentRecommendations({
      catalog: params.catalog,
      useCase: uiNeed,
      limit: 1,
    });

    const recommendation = recommendationResult.recommendations[0];
    if (!recommendation) {
      rows.push({
        uiNeed,
        resultType: 'no_match',
        guidance:
          'No reasonable Compass component match was found. Review the Storybook catalog manually for this UI need.',
      });
      summary.noMatches += 1;
      continue;
    }

    rows.push({
      uiNeed,
      resultType: 'matches_found',
      recommendation,
    });

    if (recommendation.matchType === 'direct_component') {
      summary.directComponentMatches += 1;
    } else if (recommendation.matchType === 'composition_likely') {
      summary.compositionLikely += 1;
    } else {
      summary.partialMatches += 1;
    }

    if (recommendation.gapCandidate === true) {
      summary.gapCandidates += 1;
    }

    if (recommendation.confidence === 'strong_match') {
      summary.strongMatches += 1;
    } else if (recommendation.confidence === 'possible_match') {
      summary.possibleMatches += 1;
    }
  }

  summary.totalUiNeeds = rows.length;

  const payload: ComponentRecommendationMatrixPayload = {
    ...(params.title ? { title: params.title } : {}),
    summary,
    rows,
    meta: withDedupedCount(
      {
        processedUiNeeds: rows.length,
        originalUiNeeds: params.originalUiNeeds,
      },
      params.dedupedCount,
    ),
  };

  return payload;
}
