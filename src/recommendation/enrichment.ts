import { GAP_CANDIDATE_MAX_SCORE, GAP_CANDIDATE_REVIEW_GUIDANCE } from './constants.js';
import { classifyMatchType } from './classification.js';
import type { ComponentRecommendation, ScoredRecommendation } from './types.js';

function buildCompositionHints(
  recommendation: ScoredRecommendation,
  ranked: ScoredRecommendation[],
): string[] | undefined {
  const related = ranked
    .filter((candidate) => candidate.componentPath !== recommendation.componentPath)
    .map((candidate) => ({
      componentPath: candidate.componentPath,
      sharedTags: candidate.tags.filter((tag) => recommendation.tags.includes(tag)).length,
      termOverlapCount: candidate.termOverlapCount,
      score: candidate.score,
    }))
    .filter((candidate) => candidate.sharedTags > 0 || candidate.termOverlapCount > 0)
    .sort((a, b) => {
      if (b.sharedTags !== a.sharedTags) {
        return b.sharedTags - a.sharedTags;
      }
      if (b.termOverlapCount !== a.termOverlapCount) {
        return b.termOverlapCount - a.termOverlapCount;
      }
      return b.score - a.score;
    })
    .slice(0, 3)
    .map((candidate) => candidate.componentPath);

  return related.length > 0 ? related : undefined;
}

/**
 * Adds rationale, UX notes, and gap/composition hints to a scored recommendation.
 */
export function enrichRecommendation(
  recommendation: ScoredRecommendation,
  ranked: ScoredRecommendation[],
  queryTerms: string[],
): ComponentRecommendation {
  const matchType = classifyMatchType(recommendation, queryTerms);

  const isGapCandidate =
    recommendation.confidence === 'possible_match' &&
    matchType === 'partial_match' &&
    recommendation.score < GAP_CANDIDATE_MAX_SCORE &&
    !recommendation.exactPathTitleMatch;

  if (matchType === 'direct_component') {
    return {
      ...recommendation,
      matchType,
      rationale: `Strong metadata match to ${recommendation.title} for this use case.`,
      uxNotes: 'Confirm content, interaction states, and accessibility requirements.',
    };
  }

  if (matchType === 'composition_likely') {
    return {
      ...recommendation,
      matchType,
      rationale: `${recommendation.title} looks like a core building block, but this need is usually composite.`,
      uxNotes: 'Align hierarchy, helper content, and responsive behavior for the full pattern.',
      compositionHints: buildCompositionHints(recommendation, ranked),
    };
  }

  return {
    ...recommendation,
    matchType,
    gapCandidate: isGapCandidate ? true : undefined,
    gapReviewGuidance: isGapCandidate ? GAP_CANDIDATE_REVIEW_GUIDANCE : undefined,
    rationale: `${recommendation.title} partially fits; additional pattern choices may be required.`,
    uxNotes: 'Review missing interactions and edge cases with design before implementation.',
    compositionHints: buildCompositionHints(recommendation, ranked),
  };
}
