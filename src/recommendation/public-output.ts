import type { CanonicalStorybookEntry } from '../compass-schema.js';
import type {
  PublicComponentRecommendation,
  RecommendationBuildResult,
} from '../contracts/recommendation.js';
import { enrichRecommendation } from './enrichment.js';
import { evaluateRecommendation, tokenizeQuery } from './scoring.js';
import type { RecommendationCatalog } from './types.js';

function buildEntriesByComponent(
  entries: CanonicalStorybookEntry[],
): Map<string, CanonicalStorybookEntry[]> {
  const entriesByComponent = new Map<string, CanonicalStorybookEntry[]>();

  for (const entry of entries) {
    const key = entry.componentPath ?? entry.title;
    const existing = entriesByComponent.get(key) ?? [];
    existing.push(entry);
    entriesByComponent.set(key, existing);
  }

  return entriesByComponent;
}

function toPublicRecommendation(
  recommendation: PublicComponentRecommendation,
): PublicComponentRecommendation {
  return {
    id: recommendation.id,
    componentPath: recommendation.componentPath,
    title: recommendation.title,
    storyIds: [...recommendation.storyIds].sort((a, b) => a.localeCompare(b)),
    docsIds: [...recommendation.docsIds].sort((a, b) => a.localeCompare(b)),
    tags: recommendation.tags,
    importPaths: recommendation.importPaths,
    score: recommendation.score,
    confidence: recommendation.confidence,
    evidence: recommendation.evidence,
    reasons: recommendation.reasons,
    docsAvailable: recommendation.docsAvailable,
    examplesAvailable: recommendation.examplesAvailable,
    matchType: recommendation.matchType,
    gapCandidate: recommendation.gapCandidate,
    gapReviewGuidance: recommendation.gapReviewGuidance,
    rationale: recommendation.rationale,
    uxNotes: recommendation.uxNotes,
    compositionHints: recommendation.compositionHints,
    implementationNote: recommendation.implementationNote,
  };
}

/**
 * Produces ranked public recommendations for a single use case query.
 */
export function buildComponentRecommendations(params: {
  catalog: RecommendationCatalog;
  useCase: string;
  limit: number;
}): RecommendationBuildResult {
  const queryLower = params.useCase.toLowerCase();
  const queryTerms = tokenizeQuery(params.useCase);
  const entriesByComponent = buildEntriesByComponent(params.catalog.entries);

  const ranked = params.catalog.components
    .map((component) =>
      evaluateRecommendation(
        component,
        entriesByComponent.get(component.componentPath) ?? [],
        queryLower,
        queryTerms,
      ),
    )
    .filter((recommendation) => recommendation.confidence !== 'no_match')
    .sort((a, b) =>
      b.score === a.score ? a.componentPath.localeCompare(b.componentPath) : b.score - a.score,
    );

  const recommendations = ranked
    .slice(0, params.limit)
    .map((recommendation) => enrichRecommendation(recommendation, ranked, queryTerms))
    .map((recommendation) => toPublicRecommendation(recommendation));

  return {
    resultType: recommendations.length === 0 ? 'no_match' : 'matches_found',
    recommendations,
    noMatch: recommendations.length === 0,
  };
}

/**
 * Builds the public `recommend_component` payload with meta and guidance fields.
 */
export function buildRecommendationPayload(params: {
  useCase: string;
  limit: number;
  catalog: RecommendationCatalog;
}): Record<string, unknown> {
  const recommendationResult = buildComponentRecommendations(params);
  const payload: Record<string, unknown> = {
    query: {
      useCase: params.useCase,
    },
    resultType: recommendationResult.resultType,
    recommendations: recommendationResult.recommendations,
    meta: {
      totalCandidates: params.catalog.components.length,
      returned: recommendationResult.recommendations.length,
      limit: params.limit,
      noMatch: recommendationResult.noMatch,
    },
  };

  if (recommendationResult.noMatch) {
    payload.guidance =
      'No reasonable Compass component match was found. Browse the Storybook catalog manually for this use case.';
  }

  return payload;
}
