import type { RecommendationMatchType } from '../contracts/recommendation.js';
import { COMPOSITION_SIGNAL_TERMS, DIRECT_UI_TERMS } from './constants.js';
import type { ScoredRecommendation } from './types.js';

/**
 * Classifies recommendation fit as direct, partial, or composition-oriented.
 */
export function classifyMatchType(
  recommendation: ScoredRecommendation,
  queryTerms: string[],
): RecommendationMatchType {
  if (recommendation.exactPathTitleMatch) {
    return 'direct_component';
  }

  const hasCompositionSignal = queryTerms.some((term) => COMPOSITION_SIGNAL_TERMS.has(term));
  const hasDirectUiToken = queryTerms.some((term) => DIRECT_UI_TERMS.has(term));
  const strongDirectSignal =
    recommendation.confidence === 'strong_match' && recommendation.termOverlapCount >= 2;

  if (strongDirectSignal && (!hasCompositionSignal || hasDirectUiToken)) {
    return 'direct_component';
  }

  if (hasCompositionSignal) {
    return 'composition_likely';
  }

  return 'partial_match';
}
