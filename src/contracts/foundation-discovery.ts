import type { StructuredEvidenceItem } from './evidence.js';

export const FOUNDATION_CATEGORIES = [
  'tokens',
  'color',
  'typography',
  'spacing',
  'elevation',
  'theme',
  'base_style',
  'unknown',
] as const;

export type FoundationCategory = (typeof FOUNDATION_CATEGORIES)[number];

export type FoundationSourceType =
  | 'explicit_metadata'
  | 'structured_docs'
  | 'inferred_metadata'
  | 'unavailable';

export type StyleDependencyKind = 'token' | 'theme' | 'base_style' | 'asset' | 'unknown';

export interface FoundationEntryResult {
  id: string;
  title: string;
  name: string;
  type: 'story' | 'docs';
  category: FoundationCategory;
  tags: string[];
  importPath: string | null;
  fileName: string | null;
  sourceType: FoundationSourceType;
  evidence: StructuredEvidenceItem[];
}

export interface StyleDependencyHint {
  kind: StyleDependencyKind;
  name: string;
  sourceType: FoundationSourceType;
  evidence: StructuredEvidenceItem[];
}

export interface DiscoverFoundationEntriesPayload extends Record<string, unknown> {
  resultType: 'foundations_found' | 'not_found';
  entries: FoundationEntryResult[];
  guidance: string;
  meta: {
    totalCandidates: number;
    returned: number;
    limit: number;
  };
}

export interface GetComponentStyleDependenciesPayload extends Record<string, unknown> {
  componentPath: string;
  resultType: 'dependency_hints_found' | 'not_found';
  dependencies: StyleDependencyHint[];
  guidance: string;
  meta: {
    totalCandidates: number;
    returned: number;
  };
}

interface FoundationGuidanceMeta {
  totalCandidates: number;
  returned: number;
  limit: number;
}

export interface GetDesignTokensPayload extends Record<string, unknown> {
  resultType: 'tokens_found' | 'not_found';
  tokens: FoundationEntryResult[];
  unavailable: boolean;
  guidance: string;
  meta: FoundationGuidanceMeta;
}

export interface GetColorPalettePayload extends Record<string, unknown> {
  resultType: 'colors_found' | 'not_found';
  colors: FoundationEntryResult[];
  unavailable: boolean;
  guidance: string;
  meta: FoundationGuidanceMeta;
}

export interface GetTypographyGuidancePayload extends Record<string, unknown> {
  resultType: 'guidance_found' | 'not_found';
  typography: FoundationEntryResult[];
  unavailable: boolean;
  guidance: string;
  meta: FoundationGuidanceMeta;
}

export interface GetSpacingGuidancePayload extends Record<string, unknown> {
  resultType: 'guidance_found' | 'not_found';
  spacing: FoundationEntryResult[];
  unavailable: boolean;
  guidance: string;
  meta: FoundationGuidanceMeta;
}

export interface GetBaseStyleGuidancePayload extends Record<string, unknown> {
  resultType: 'guidance_found' | 'not_found';
  baseStyles: FoundationEntryResult[];
  unavailable: boolean;
  guidance: string;
  meta: FoundationGuidanceMeta;
}

export interface GetThemeUsageExamplesPayload extends Record<string, unknown> {
  resultType: 'guidance_found' | 'not_found';
  themes: FoundationEntryResult[];
  unavailable: boolean;
  guidance: string;
  meta: FoundationGuidanceMeta;
}
