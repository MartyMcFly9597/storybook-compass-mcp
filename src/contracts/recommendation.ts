import type { RecommendationEvidenceItem } from './evidence.js';

export type RecommendationConfidence = 'strong_match' | 'possible_match' | 'no_match';

export type RecommendationMatchType = 'direct_component' | 'partial_match' | 'composition_likely';

export interface PublicComponentRecommendation {
  id: string;
  componentPath: string;
  title: string;
  storyIds: string[];
  docsIds: string[];
  tags: string[];
  importPaths: string[];
  score: number;
  confidence: RecommendationConfidence;
  // `evidence` is the machine-readable public signal list for stable MCP consumers.
  evidence: RecommendationEvidenceItem[];
  // `reasons` is legacy prose retained for compatibility with existing recommendation consumers.
  reasons: string[];
  docsAvailable: boolean;
  examplesAvailable: boolean;
  matchType: RecommendationMatchType;
  gapCandidate?: true;
  gapReviewGuidance?: string;
  rationale: string;
  uxNotes: string;
  compositionHints?: string[];
  implementationNote: string;
}

export interface RecommendationBuildResult {
  resultType: 'matches_found' | 'no_match';
  recommendations: PublicComponentRecommendation[];
  noMatch: boolean;
}

export interface ComponentRecommendationMatrixRow {
  uiNeed: string;
  resultType: 'matches_found' | 'no_match';
  recommendation?: PublicComponentRecommendation;
  guidance?: string;
}

export interface ComponentRecommendationMatrixSummary {
  totalUiNeeds: number;
  directComponentMatches: number;
  compositionLikely: number;
  partialMatches: number;
  gapCandidates: number;
  noMatches: number;
  strongMatches: number;
  possibleMatches: number;
}

export interface ComponentRecommendationMatrixMeta {
  processedUiNeeds: number;
  originalUiNeeds: number;
  dedupedCount?: number;
}

export interface ComponentRecommendationMatrixPayload extends Record<string, unknown> {
  title?: string;
  summary: ComponentRecommendationMatrixSummary;
  rows: ComponentRecommendationMatrixRow[];
  meta: ComponentRecommendationMatrixMeta;
}
