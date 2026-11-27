import type { PublicComponentRecommendation } from '../contracts/recommendation.js';
import type { CanonicalComponentGroup, CanonicalStorybookEntry } from '../compass-schema.js';

export interface RecommendationCatalog {
  entries: CanonicalStorybookEntry[];
  components: CanonicalComponentGroup[];
}

interface RecommendationInternals {
  exactPathTitleMatch: boolean;
  termOverlapCount: number;
}

export interface ScoredRecommendation
  extends
    Omit<
      PublicComponentRecommendation,
      | 'matchType'
      | 'gapCandidate'
      | 'gapReviewGuidance'
      | 'rationale'
      | 'uxNotes'
      | 'compositionHints'
    >,
    RecommendationInternals {}

export interface ComponentRecommendation
  extends PublicComponentRecommendation, RecommendationInternals {}
