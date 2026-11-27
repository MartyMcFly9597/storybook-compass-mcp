export const DEFAULT_RECOMMEND_LIMIT = 5;
export const MAX_RECOMMEND_LIMIT = 10;
export const MAX_EVIDENCE_ITEMS = 5;
export const ALIAS_MATCH_SCORE_MULTIPLIER = 0.5;
export const MAX_ALIAS_SCORE_PER_RECOMMENDATION = 20;
export const GAP_CANDIDATE_MAX_SCORE = 50;
export const GAP_CANDIDATE_REVIEW_GUIDANCE =
  'Partial metadata match only. Review the Storybook catalog manually before treating this as a confirmed gap.';
export const FRAMEWORK_MISMATCH_NOTE =
  'Storybook examples may target a different framework than your application; treat them as pattern guidance unless a compatible package exists.';

export const COMPOSITION_SIGNAL_TERMS: ReadonlySet<string> = new Set([
  'selector',
  'listing',
  'summary',
  'section',
  'sidebar',
  'filter',
  'passenger',
  'package',
  'review',
  'results',
]);

export const DIRECT_UI_TERMS: ReadonlySet<string> = new Set([
  'button',
  'cta',
  'date',
  'picker',
  'alert',
  'drawer',
  'modal',
  'input',
  'field',
]);

// Keep this small and directional to avoid broad false positives.
// `drawer` intentionally appears in both DIRECT_UI_TERMS and alias rules:
// the former influences classification and the latter influences score expansion.
export const QUERY_TERM_ALIAS_RULES: ReadonlyArray<{
  sourceTerm: string;
  expandToTerms: readonly string[];
}> = [
  { sourceTerm: 'cta', expandToTerms: ['button', 'action'] },
  { sourceTerm: 'passenger', expandToTerms: ['count', 'stepper', 'occupancy'] },
  { sourceTerm: 'occupancy', expandToTerms: ['passenger', 'count', 'stepper'] },
  { sourceTerm: 'drawer', expandToTerms: ['panel'] },
  { sourceTerm: 'trip', expandToTerms: ['card'] },
  { sourceTerm: 'result', expandToTerms: ['card'] },
  { sourceTerm: 'results', expandToTerms: ['card'] },
];
