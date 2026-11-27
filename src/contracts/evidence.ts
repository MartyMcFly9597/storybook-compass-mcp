export interface StructuredEvidenceItem {
  kind: string;
  detail?: string;
}

// Reference list for currently used generic evidence kind values across non-recommendation payloads.
// Keep StructuredEvidenceItem.kind as string for extensibility across tools and metadata sources.
export const KNOWN_STRUCTURED_EVIDENCE_KINDS = [
  'category_signal_metadata',
  'category_signal_path',
  'category_signal_missing',
  'query_match_id',
  'query_match_title',
  'query_match_name',
  'query_match_tag',
  'query_match_import_path',
  'query_match_file_name',
  'dependency_signal_metadata',
  'dependency_signal_path',
  'shared_directory_prefix',
] as const;

export type RecommendationEvidenceKind =
  | 'exact_path_title_match'
  | 'path_title_contains_query'
  | 'path_title_term_match'
  | 'alias_term_match'
  | 'tag_exact_match'
  | 'tag_contains_query'
  | 'tag_term_match'
  | 'id_query_match'
  | 'id_term_match'
  | 'story_name_query_match'
  | 'story_name_term_match'
  | 'import_path_query_match'
  | 'import_path_term_match'
  | 'docs_available'
  | 'examples_available';

// Recommendation evidence is the stricter, tool-specific evidence shape.
// Foundation and other generic public payloads should use StructuredEvidenceItem.
export interface RecommendationEvidenceItem {
  kind: RecommendationEvidenceKind;
  detail?: string;
}

export type RecommendationEvidence = RecommendationEvidenceItem[];
