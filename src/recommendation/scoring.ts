import type {
  CanonicalComponentGroup,
  CanonicalStorybookEntry,
  RecommendationEvidence,
  RecommendationEvidenceItem,
} from '../compass-schema.js';
import type { RecommendationConfidence } from '../contracts/recommendation.js';
import {
  ALIAS_MATCH_SCORE_MULTIPLIER,
  FRAMEWORK_MISMATCH_NOTE,
  MAX_ALIAS_SCORE_PER_RECOMMENDATION,
  MAX_EVIDENCE_ITEMS,
  QUERY_TERM_ALIAS_RULES,
} from './constants.js';
import type { ScoredRecommendation } from './types.js';

/**
 * Tokenizes a free-text query into normalized, deduplicated search terms.
 */
export function tokenizeQuery(input: string): string[] {
  return [
    ...new Set(
      input
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length >= 2),
    ),
  ];
}

interface ExpandedQueryTerms {
  directTerms: string[];
  aliasTerms: string[];
  aliasSourcesByTerm: Map<string, string[]>;
}

function expandQueryTermsWithAliases(queryTerms: string[]): ExpandedQueryTerms {
  const directTerms = [...new Set(queryTerms)];
  const directTermSet = new Set(directTerms);
  const aliasSourcesByTerm = new Map<string, string[]>();

  for (const term of directTerms) {
    const rule = QUERY_TERM_ALIAS_RULES.find((candidate) => candidate.sourceTerm === term);
    if (!rule) {
      continue;
    }

    for (const targetTerm of rule.expandToTerms) {
      if (directTermSet.has(targetTerm)) {
        continue;
      }

      const existingSources = aliasSourcesByTerm.get(targetTerm) ?? [];
      if (!existingSources.includes(term)) {
        aliasSourcesByTerm.set(targetTerm, [...existingSources, term]);
      }
    }
  }

  return {
    directTerms,
    aliasTerms: [...aliasSourcesByTerm.keys()],
    aliasSourcesByTerm,
  };
}

function confidenceFromScore(score: number): RecommendationConfidence {
  if (score >= 90) {
    return 'strong_match';
  }

  if (score >= 20) {
    return 'possible_match';
  }

  return 'no_match';
}

function findMatchingTerms(fields: string[], terms: string[]): string[] {
  return terms.filter((term) => fields.some((field) => field.includes(term)));
}

function scaledAliasScore(points: number): number {
  return Math.max(1, Math.round(points * ALIAS_MATCH_SCORE_MULTIPLIER));
}

function buildAliasEvidenceDetail(
  fieldLabel: string,
  aliasTerms: string[],
  aliasSourcesByTerm: Map<string, string[]>,
): string {
  const sourceTerms = [
    ...new Set(aliasTerms.flatMap((term) => aliasSourcesByTerm.get(term) ?? [])),
  ];
  return `${fieldLabel} alias terms matched: ${aliasTerms.join(', ')} (from ${sourceTerms.join(', ')}).`;
}

function applyMatchSignals(params: {
  componentPathLower: string;
  titleLower: string;
  tagFields: string[];
  idFields: string[];
  importPathFields: string[];
  storyNameFields: string[];
  queryLower: string;
  directQueryTerms: string[];
  aliasQueryTerms: string[];
  aliasSourcesByTerm: Map<string, string[]>;
  addSignal: (points: number, kind: RecommendationEvidenceItem['kind'], detail?: string) => void;
  reasons: string[];
}): number {
  const titlePathTerms = findMatchingTerms(
    [params.componentPathLower, params.titleLower],
    params.directQueryTerms,
  );
  if (titlePathTerms.length > 0) {
    params.addSignal(
      Math.min(48, titlePathTerms.length * 16),
      'path_title_term_match',
      `Component path/title matched terms: ${titlePathTerms.join(', ')}.`,
    );
    params.reasons.push(`Component path/title matched terms: ${titlePathTerms.join(', ')}.`);
  }

  const titlePathAliasTerms = findMatchingTerms(
    [params.componentPathLower, params.titleLower],
    params.aliasQueryTerms,
  );
  if (titlePathAliasTerms.length > 0) {
    const points = scaledAliasScore(Math.min(48, titlePathAliasTerms.length * 16));
    const detail = buildAliasEvidenceDetail(
      'Component path/title',
      titlePathAliasTerms,
      params.aliasSourcesByTerm,
    );
    params.addSignal(points, 'alias_term_match', detail);
    params.reasons.push(detail);
  }

  if (params.tagFields.includes(params.queryLower)) {
    params.addSignal(55, 'tag_exact_match', `Tag matched query: ${params.queryLower}.`);
    params.reasons.push(`Tag matched query: ${params.queryLower}.`);
  } else if (params.tagFields.some((tag) => tag.includes(params.queryLower))) {
    params.addSignal(35, 'tag_contains_query', 'Tag contains the use case query.');
    params.reasons.push('Tag contains the use case query.');
  }

  const tagTerms = findMatchingTerms(params.tagFields, params.directQueryTerms);
  if (tagTerms.length > 0) {
    params.addSignal(
      Math.min(48, tagTerms.length * 24),
      'tag_term_match',
      `Tag terms matched: ${tagTerms.join(', ')}.`,
    );
    params.reasons.push(`Tag terms matched: ${tagTerms.join(', ')}.`);
  }

  const tagAliasTerms = findMatchingTerms(params.tagFields, params.aliasQueryTerms);
  if (tagAliasTerms.length > 0) {
    const points = scaledAliasScore(Math.min(48, tagAliasTerms.length * 24));
    const detail = buildAliasEvidenceDetail('Tag', tagAliasTerms, params.aliasSourcesByTerm);
    params.addSignal(points, 'alias_term_match', detail);
    params.reasons.push(detail);
  }

  if (params.idFields.some((id) => id.includes(params.queryLower))) {
    params.addSignal(40, 'id_query_match', 'Story/docs id matched the use case query.');
    params.reasons.push('Story/docs id matched the use case query.');
  }

  const idTerms = findMatchingTerms(params.idFields, params.directQueryTerms);
  if (idTerms.length > 0) {
    params.addSignal(
      Math.min(30, idTerms.length * 10),
      'id_term_match',
      `Story/docs id terms matched: ${idTerms.join(', ')}.`,
    );
    params.reasons.push(`Story/docs id terms matched: ${idTerms.join(', ')}.`);
  }

  const idAliasTerms = findMatchingTerms(params.idFields, params.aliasQueryTerms);
  if (idAliasTerms.length > 0) {
    const points = scaledAliasScore(Math.min(30, idAliasTerms.length * 10));
    const detail = buildAliasEvidenceDetail(
      'Story/docs id',
      idAliasTerms,
      params.aliasSourcesByTerm,
    );
    params.addSignal(points, 'alias_term_match', detail);
    params.reasons.push(detail);
  }

  if (params.storyNameFields.some((name) => name.includes(params.queryLower))) {
    params.addSignal(
      34,
      'story_name_query_match',
      'Story/example name matched the use case query.',
    );
    params.reasons.push('Story/example name matched the use case query.');
  }

  const storyNameTerms = findMatchingTerms(params.storyNameFields, params.directQueryTerms);
  if (storyNameTerms.length > 0) {
    params.addSignal(
      Math.min(36, storyNameTerms.length * 12),
      'story_name_term_match',
      `Story/example terms matched: ${storyNameTerms.join(', ')}.`,
    );
    params.reasons.push(`Story/example terms matched: ${storyNameTerms.join(', ')}.`);
  }

  const storyNameAliasTerms = findMatchingTerms(params.storyNameFields, params.aliasQueryTerms);
  if (storyNameAliasTerms.length > 0) {
    const points = scaledAliasScore(Math.min(36, storyNameAliasTerms.length * 12));
    const detail = buildAliasEvidenceDetail(
      'Story/example',
      storyNameAliasTerms,
      params.aliasSourcesByTerm,
    );
    params.addSignal(points, 'alias_term_match', detail);
    params.reasons.push(detail);
  }

  if (params.importPathFields.some((path) => path.includes(params.queryLower))) {
    params.addSignal(30, 'import_path_query_match', 'Import path matched the use case query.');
    params.reasons.push('Import path matched the use case query.');
  }

  const importPathTerms = findMatchingTerms(params.importPathFields, params.directQueryTerms);
  if (importPathTerms.length > 0) {
    params.addSignal(
      Math.min(24, importPathTerms.length * 8),
      'import_path_term_match',
      `Import path terms matched: ${importPathTerms.join(', ')}.`,
    );
    params.reasons.push(`Import path terms matched: ${importPathTerms.join(', ')}.`);
  }

  const importPathAliasTerms = findMatchingTerms(params.importPathFields, params.aliasQueryTerms);
  if (importPathAliasTerms.length > 0) {
    const points = scaledAliasScore(Math.min(24, importPathAliasTerms.length * 8));
    const detail = buildAliasEvidenceDetail(
      'Import path',
      importPathAliasTerms,
      params.aliasSourcesByTerm,
    );
    params.addSignal(points, 'alias_term_match', detail);
    params.reasons.push(detail);
  }

  return params.directQueryTerms.filter(
    (term) =>
      params.componentPathLower.includes(term) ||
      params.titleLower.includes(term) ||
      params.tagFields.some((tag) => tag.includes(term)),
  ).length;
}

/**
 * Scores one component against query terms and returns an internal recommendation model.
 */
export function evaluateRecommendation(
  component: CanonicalComponentGroup,
  entries: CanonicalStorybookEntry[],
  queryLower: string,
  queryTerms: string[],
): ScoredRecommendation {
  let score = 0;
  let aliasScoreContribution = 0;
  const reasons: string[] = [];
  const scoringEvidence: RecommendationEvidence = [];

  const addSignal = (points: number, kind: RecommendationEvidenceItem['kind'], detail?: string) => {
    if (kind === 'alias_term_match') {
      const remainingAliasCapacity = MAX_ALIAS_SCORE_PER_RECOMMENDATION - aliasScoreContribution;
      if (remainingAliasCapacity <= 0) {
        return;
      }

      const appliedPoints = Math.min(points, remainingAliasCapacity);
      aliasScoreContribution += appliedPoints;
      score += appliedPoints;
      scoringEvidence.push(detail === undefined ? { kind } : { kind, detail });
      return;
    }

    score += points;
    scoringEvidence.push(detail === undefined ? { kind } : { kind, detail });
  };

  const componentPathLower = component.componentPath.toLowerCase();
  const titleLower = component.title.toLowerCase();
  const expandedQueryTerms = expandQueryTermsWithAliases(queryTerms);
  const tagFields = component.tags.map((tag) => tag.toLowerCase());
  const idFields = [...component.storyIds, ...component.docsIds].map((id) => id.toLowerCase());
  const importPathFields = component.importPaths.map((path) => path.toLowerCase());
  const storyNameFields = entries
    .filter((entry) => entry.type === 'story')
    .map((entry) => entry.name.toLowerCase());

  const exactPathTitleMatch = componentPathLower === queryLower || titleLower === queryLower;

  if (exactPathTitleMatch) {
    addSignal(120, 'exact_path_title_match', 'Exact component path/title match.');
    reasons.push('Exact component path/title match.');
  }

  if (componentPathLower.includes(queryLower) || titleLower.includes(queryLower)) {
    addSignal(70, 'path_title_contains_query', 'Component path/title contains the use case query.');
    reasons.push('Component path/title contains the use case query.');
  }

  const termOverlapCount = applyMatchSignals({
    componentPathLower,
    titleLower,
    tagFields,
    idFields,
    importPathFields,
    storyNameFields,
    queryLower,
    directQueryTerms: expandedQueryTerms.directTerms,
    aliasQueryTerms: expandedQueryTerms.aliasTerms,
    aliasSourcesByTerm: expandedQueryTerms.aliasSourcesByTerm,
    addSignal,
    reasons,
  });

  const confidence = confidenceFromScore(score);
  const hasDocsBody = entries.some((entry) => entry.hasStructuredDocsBody);
  const docsAvailable = component.hasDocsEntry || hasDocsBody;
  const examplesAvailable = entries.some((entry) => entry.type === 'story');

  const availabilityEvidence: RecommendationEvidence = [];
  if (docsAvailable) {
    availabilityEvidence.push({ kind: 'docs_available' });
  }
  if (examplesAvailable) {
    availabilityEvidence.push({ kind: 'examples_available' });
  }

  const scoringSlots = Math.max(0, MAX_EVIDENCE_ITEMS - availabilityEvidence.length);
  const evidence: RecommendationEvidenceItem[] = [];
  for (const item of scoringEvidence.slice(0, scoringSlots)) {
    evidence.push(item);
  }
  for (const item of availabilityEvidence) {
    evidence.push(item);
  }

  return {
    id: component.componentPath,
    componentPath: component.componentPath,
    title: component.title,
    storyIds: component.storyIds,
    docsIds: component.docsIds,
    tags: component.tags,
    importPaths: component.importPaths,
    score,
    confidence,
    evidence,
    reasons: reasons.slice(0, 5),
    docsAvailable,
    examplesAvailable,
    implementationNote: FRAMEWORK_MISMATCH_NOTE,
    exactPathTitleMatch,
    termOverlapCount,
  };
}
