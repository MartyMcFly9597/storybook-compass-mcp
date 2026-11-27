import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type {
  DiscoverFoundationEntriesPayload,
  FoundationCategory,
  FoundationEntryResult,
  FoundationSourceType,
  GetComponentStyleDependenciesPayload,
  StyleDependencyHint,
  StyleDependencyKind,
} from '../contracts/foundation-discovery.js';
import { FOUNDATION_CATEGORIES } from '../contracts/foundation-discovery.js';
import { createToolError } from '../error-contract.js';
import type { CanonicalStorybookEntry } from '../compass-schema.js';
import type { StructuredEvidenceItem } from '../contracts/evidence.js';
import { isRecord } from '../utils/is-record.js';
import { addStaleMetadataToPayload, loadCatalogWithCache } from './metadata-cache.js';
import { toText, toTextAndStructured } from './json-response.js';
import {
  discoverFoundationEntriesOutputSchema,
  getComponentStyleDependenciesOutputSchema,
} from './output-schema.js';
import type { ToolDefinition } from './types.js';

const FOUNDATION_LIMIT_DEFAULT = 50;
const FOUNDATION_LIMIT_MAX = FOUNDATION_LIMIT_DEFAULT;
const MIN_SHARED_PREFIX_DEPTH = 2;

interface DiscoverFoundationArgs {
  category?: FoundationCategory;
  query?: string;
  limit: number;
}

interface SpecializedFoundationArgs {
  query?: string;
  limit: number;
}

const TOKEN_TERMS = ['token', 'tokens', 'design-token', 'design-tokens'] as const;
const COLOR_TERMS = ['color', 'colour', 'palette'] as const;
const TYPOGRAPHY_TERMS = ['typography', 'type', 'font'] as const;
const SPACING_TERMS = ['spacing', 'space', 'gap'] as const;
const ELEVATION_TERMS = ['elevation', 'shadow'] as const;
const THEME_TERMS = ['theme', 'themes'] as const;
const BASE_STYLE_TERMS = ['base', 'global', 'reset', 'style', 'styles', 'stylesheet'] as const;

const CATEGORY_TERMS: ReadonlyArray<{
  category: FoundationCategory;
  terms: readonly string[];
}> = [
  { category: 'tokens', terms: TOKEN_TERMS },
  { category: 'color', terms: COLOR_TERMS },
  { category: 'typography', terms: TYPOGRAPHY_TERMS },
  { category: 'spacing', terms: SPACING_TERMS },
  { category: 'elevation', terms: ELEVATION_TERMS },
  { category: 'theme', terms: THEME_TERMS },
  { category: 'base_style', terms: BASE_STYLE_TERMS },
];

const DEPENDENCY_SIGNAL_TERMS = [
  'design-tokens',
  'theme',
  'base',
  'global',
  'styles',
  'tokens',
  'colour',
  'color',
  'typography',
  'spacing',
] as const;

const CATEGORY_SORT_ORDER: Record<FoundationCategory, number> = {
  tokens: 0,
  color: 1,
  typography: 2,
  spacing: 3,
  elevation: 4,
  theme: 5,
  base_style: 6,
  unknown: 7,
};

const DEPENDENCY_KIND_SORT_ORDER: Record<StyleDependencyKind, number> = {
  token: 0,
  theme: 1,
  base_style: 2,
  asset: 3,
  unknown: 4,
};

export const discoverFoundationEntriesToolDefinition: ToolDefinition = {
  name: 'discover_foundation_entries',
  description:
    'Returns metadata-derived discovery guidance for foundation-related Compass catalog entries only; not authoritative token values, CSS, package APIs, or rendered docs.',
  inputSchema: {
    type: 'object',
    properties: {
      category: {
        type: 'string',
        enum: [...FOUNDATION_CATEGORIES],
        description: 'Optional foundation category filter. Use one of the enum values.',
      },
      query: {
        type: 'string',
        description:
          'Optional free-text filter matched against title, path, tags, and import path metadata.',
      },
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: FOUNDATION_LIMIT_MAX,
        description: `Maximum entries to return. Defaults to ${FOUNDATION_LIMIT_DEFAULT} when omitted, with a hard maximum of ${FOUNDATION_LIMIT_MAX}.`,
      },
    },
    additionalProperties: false,
  },
  outputSchema: discoverFoundationEntriesOutputSchema,
};

export const getComponentStyleDependenciesToolDefinition: ToolDefinition = {
  name: 'get_component_style_dependencies',
  description:
    'Returns metadata-derived discovery guidance for style dependency hints on a known component path only; not authoritative token values, CSS, package APIs, or rendered docs.',
  inputSchema: {
    type: 'object',
    properties: {
      componentPath: {
        type: 'string',
        description:
          'Normalized Compass component path to inspect (for example: Forms/TextInput). Case-insensitive exact match.',
      },
    },
    required: ['componentPath'],
    additionalProperties: false,
  },
  outputSchema: getComponentStyleDependenciesOutputSchema,
};

const FOUNDATION_SPECIALIZED_INPUT_SCHEMA = {
  type: 'object',
  properties: {
    query: {
      type: 'string',
      description: 'Optional free-text filter matched against foundation metadata fields.',
    },
    limit: {
      type: 'integer',
      minimum: 1,
      maximum: FOUNDATION_LIMIT_MAX,
      description: `Maximum entries to return. Defaults to ${FOUNDATION_LIMIT_DEFAULT} when omitted, with a hard maximum of ${FOUNDATION_LIMIT_MAX}.`,
    },
  },
  additionalProperties: false,
} as const;

export const getDesignTokensToolDefinition: ToolDefinition = {
  name: 'get_design_tokens',
  description:
    'Returns metadata-discovered Compass design token guidance with source confidence and evidence.',
  inputSchema: FOUNDATION_SPECIALIZED_INPUT_SCHEMA,
};

export const getColorPaletteToolDefinition: ToolDefinition = {
  name: 'get_color_palette',
  description:
    'Returns metadata-discovered Compass color guidance with explicit unavailable handling.',
  inputSchema: FOUNDATION_SPECIALIZED_INPUT_SCHEMA,
};

export const getTypographyGuidanceToolDefinition: ToolDefinition = {
  name: 'get_typography_guidance',
  description:
    'Returns metadata-discovered Compass typography guidance with source confidence and evidence.',
  inputSchema: FOUNDATION_SPECIALIZED_INPUT_SCHEMA,
};

export const getSpacingGuidanceToolDefinition: ToolDefinition = {
  name: 'get_spacing_guidance',
  description:
    'Returns metadata-discovered Compass spacing guidance with source confidence and evidence.',
  inputSchema: FOUNDATION_SPECIALIZED_INPUT_SCHEMA,
};

export const getBaseStyleGuidanceToolDefinition: ToolDefinition = {
  name: 'get_base_style_guidance',
  description:
    'Returns metadata-discovered Compass base-style guidance with explicit unavailable handling.',
  inputSchema: FOUNDATION_SPECIALIZED_INPUT_SCHEMA,
};

export const getThemeUsageExamplesToolDefinition: ToolDefinition = {
  name: 'get_theme_usage_examples',
  description: 'Returns metadata-discovered Compass theme usage guidance and examples.',
  inputSchema: FOUNDATION_SPECIALIZED_INPUT_SCHEMA,
};

function normalizeText(value: string): string {
  return value.toLowerCase();
}

function toSearchTokens(value: string): string[] {
  return normalizeText(value)
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 0);
}

function fieldMatchesTerm(value: string, term: string): boolean {
  const normalizedValue = normalizeText(value);
  if (term.includes('-')) {
    return normalizedValue.includes(term);
  }

  return toSearchTokens(value).includes(term);
}

function findFirstMatchingField(values: string[], terms: readonly string[]): string | undefined {
  for (const value of values) {
    if (terms.some((term) => fieldMatchesTerm(value, term))) {
      return value;
    }
  }

  return undefined;
}

type ParseValueResult<T> = { ok: true; value: T } | { ok: false; error: CallToolResult };

const DISCOVER_FOUNDATION_ALLOWED_KEYS = new Set(['category', 'query', 'limit']);
const INVALID_CATEGORY_MESSAGE = 'category must be one of the supported foundation categories.';
const INVALID_LIMIT_MESSAGE = `limit must be an integer between 1 and ${FOUNDATION_LIMIT_MAX}.`;

function parseDiscoverFoundationCategory(
  rawCategory: unknown,
): ParseValueResult<FoundationCategory | undefined> {
  if (rawCategory === undefined) {
    return { ok: true, value: undefined };
  }

  if (typeof rawCategory !== 'string') {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', INVALID_CATEGORY_MESSAGE),
    };
  }

  if (!FOUNDATION_CATEGORIES.includes(rawCategory as FoundationCategory)) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', INVALID_CATEGORY_MESSAGE),
    };
  }

  return {
    ok: true,
    value: rawCategory as FoundationCategory,
  };
}

function parseDiscoverFoundationQuery(rawQuery: unknown): ParseValueResult<string | undefined> {
  if (rawQuery === undefined) {
    return { ok: true, value: undefined };
  }

  if (typeof rawQuery !== 'string') {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', 'query must be a string when provided.'),
    };
  }

  const trimmed = rawQuery.trim();
  return {
    ok: true,
    value: trimmed.length > 0 ? trimmed : undefined,
  };
}

function parseDiscoverFoundationLimit(rawLimit: unknown): ParseValueResult<number> {
  if (rawLimit === undefined) {
    return { ok: true, value: FOUNDATION_LIMIT_DEFAULT };
  }

  if (typeof rawLimit !== 'number' || !Number.isInteger(rawLimit)) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', INVALID_LIMIT_MESSAGE),
    };
  }

  if (rawLimit < 1 || rawLimit > FOUNDATION_LIMIT_MAX) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', INVALID_LIMIT_MESSAGE),
    };
  }

  return {
    ok: true,
    value: rawLimit,
  };
}

function validateDiscoverFoundationKeys(rawArgs: Record<string, unknown>): CallToolResult | null {
  const unknownKey = Object.keys(rawArgs).find((key) => !DISCOVER_FOUNDATION_ALLOWED_KEYS.has(key));
  if (!unknownKey) {
    return null;
  }

  return createToolError('INVALID_INPUT', `Unknown top-level property: ${unknownKey}.`);
}

function parseDiscoverFoundationArgs(
  rawArgs: unknown,
): { ok: true; value: DiscoverFoundationArgs } | { ok: false; error: CallToolResult } {
  if (rawArgs === undefined) {
    return {
      ok: true,
      value: {
        limit: FOUNDATION_LIMIT_DEFAULT,
      },
    };
  }

  if (!isRecord(rawArgs)) {
    return {
      ok: false,
      error: createToolError(
        'INVALID_INPUT',
        'discover_foundation_entries arguments must be an object.',
      ),
    };
  }

  const keyValidationError = validateDiscoverFoundationKeys(rawArgs);
  if (keyValidationError) {
    return {
      ok: false,
      error: keyValidationError,
    };
  }

  const categoryResult = parseDiscoverFoundationCategory(rawArgs.category);
  if (!categoryResult.ok) {
    return { ok: false, error: categoryResult.error };
  }

  const queryResult = parseDiscoverFoundationQuery(rawArgs.query);
  if (!queryResult.ok) {
    return { ok: false, error: queryResult.error };
  }

  const limitResult = parseDiscoverFoundationLimit(rawArgs.limit);
  if (!limitResult.ok) {
    return { ok: false, error: limitResult.error };
  }

  const category = categoryResult.value;
  const query = queryResult.value;
  const limit = limitResult.value;

  return {
    ok: true,
    value: {
      ...(category ? { category } : {}),
      ...(query ? { query } : {}),
      limit,
    },
  };
}

function parseSpecializedFoundationArgs(
  toolName: string,
  rawArgs: unknown,
): { ok: true; value: SpecializedFoundationArgs } | { ok: false; error: CallToolResult } {
  if (rawArgs === undefined) {
    return {
      ok: true,
      value: {
        limit: FOUNDATION_LIMIT_DEFAULT,
      },
    };
  }

  if (!isRecord(rawArgs)) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', `${toolName} arguments must be an object.`),
    };
  }

  const allowedKeys = new Set(['query', 'limit']);
  const unknownKey = Object.keys(rawArgs).find((key) => !allowedKeys.has(key));
  if (unknownKey) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', `Unknown top-level property: ${unknownKey}.`),
    };
  }

  const queryResult = parseDiscoverFoundationQuery(rawArgs.query);
  if (!queryResult.ok) {
    return { ok: false, error: queryResult.error };
  }

  const limitResult = parseDiscoverFoundationLimit(rawArgs.limit);
  if (!limitResult.ok) {
    return { ok: false, error: limitResult.error };
  }

  const query = queryResult.value;
  const limit = limitResult.value;

  return {
    ok: true,
    value: {
      ...(query ? { query } : {}),
      limit,
    },
  };
}

function collectFoundationEntries(
  catalogEntries: CanonicalStorybookEntry[],
  args: DiscoverFoundationArgs,
): { entries: FoundationEntryResult[]; totalCandidates: number } {
  const queryLower = args.query ? normalizeText(args.query) : undefined;

  const mapped = catalogEntries
    .map((entry) => {
      const categoryResult = classifyFoundationCategory(entry);
      const queryEvidence = queryLower ? buildQueryEvidence(entry, queryLower) : [];
      const hasPositiveFoundationSignal =
        categoryResult.category !== 'unknown' && categoryResult.sourceType !== 'unavailable';

      if (!hasPositiveFoundationSignal) {
        return null;
      }

      const categoryMatches =
        args.category === undefined || categoryResult.category === args.category;
      const queryMatches = queryLower === undefined || queryEvidence.length > 0;

      if (!categoryMatches || !queryMatches) {
        return null;
      }

      return mapFoundationEntry(entry, categoryResult, queryEvidence);
    })
    .filter((entry): entry is FoundationEntryResult => entry !== null);

  const sorted = sortFoundationEntries(mapped);
  const entries = sorted.slice(0, args.limit);

  return {
    entries,
    totalCandidates: catalogEntries.length,
  };
}

/**
 * Classifies a catalog entry into a foundation category with evidence and source type.
 */
export function classifyFoundationCategory(entry: CanonicalStorybookEntry): {
  category: FoundationCategory;
  sourceType: FoundationSourceType;
  evidence: StructuredEvidenceItem[];
} {
  const fields = [entry.title, entry.name, entry.id, ...(entry.tags ?? [])].filter(
    (value) => value.length > 0,
  );
  const inferredFields = [entry.importPath ?? '', entry.fileName ?? ''].filter(
    (value) => value.length > 0,
  );

  for (const mapping of CATEGORY_TERMS) {
    const explicitMatch = findFirstMatchingField(fields, mapping.terms);

    if (explicitMatch) {
      const sourceType: FoundationSourceType =
        entry.type === 'docs' ? 'structured_docs' : 'explicit_metadata';
      return {
        category: mapping.category,
        sourceType,
        evidence: [{ kind: 'category_signal_metadata', detail: explicitMatch }],
      };
    }

    const inferredMatch = findFirstMatchingField(inferredFields, mapping.terms);

    if (inferredMatch) {
      return {
        category: mapping.category,
        sourceType: 'inferred_metadata',
        evidence: [{ kind: 'category_signal_path', detail: inferredMatch }],
      };
    }
  }

  return {
    category: 'unknown',
    sourceType: 'unavailable',
    evidence: [{ kind: 'category_signal_missing' }],
  };
}

function buildQueryEvidence(
  entry: CanonicalStorybookEntry,
  query: string,
): StructuredEvidenceItem[] {
  const queryLower = normalizeText(query);
  const evidence: StructuredEvidenceItem[] = [];
  const fields: Array<{ kind: string; value: string | null }> = [
    { kind: 'query_match_id', value: entry.id },
    { kind: 'query_match_title', value: entry.title },
    { kind: 'query_match_name', value: entry.name },
    { kind: 'query_match_import_path', value: entry.importPath },
    { kind: 'query_match_file_name', value: entry.fileName },
  ];

  for (const tag of entry.tags) {
    fields.push({ kind: 'query_match_tag', value: tag });
  }

  for (const field of fields) {
    if (typeof field.value !== 'string') {
      continue;
    }

    if (normalizeText(field.value).includes(queryLower)) {
      evidence.push({ kind: field.kind, detail: field.value });
    }
  }

  return evidence;
}

function mapFoundationEntry(
  entry: CanonicalStorybookEntry,
  categoryResult: {
    category: FoundationCategory;
    sourceType: FoundationSourceType;
    evidence: StructuredEvidenceItem[];
  },
  queryEvidence: StructuredEvidenceItem[],
): FoundationEntryResult {
  return {
    id: entry.id,
    title: entry.title,
    name: entry.name,
    type: entry.type,
    category: categoryResult.category,
    tags: entry.tags,
    importPath: entry.importPath,
    fileName: entry.fileName,
    sourceType: categoryResult.sourceType,
    evidence: [...categoryResult.evidence, ...queryEvidence],
  };
}

function sortFoundationEntries(entries: FoundationEntryResult[]): FoundationEntryResult[] {
  const sortedEntries = [...entries];
  sortedEntries.sort((a, b) => {
    if (CATEGORY_SORT_ORDER[a.category] !== CATEGORY_SORT_ORDER[b.category]) {
      return CATEGORY_SORT_ORDER[a.category] - CATEGORY_SORT_ORDER[b.category];
    }
    const titleOrder = a.title.localeCompare(b.title);
    if (titleOrder !== 0) {
      return titleOrder;
    }
    return a.id.localeCompare(b.id);
  });

  return sortedEntries;
}

function sharedDirectoryPrefixLength(a: string, b: string): number {
  const aParts = a.split('/').filter((part) => part.length > 0);
  const bParts = b.split('/').filter((part) => part.length > 0);
  const max = Math.min(aParts.length, bParts.length);
  let index = 0;
  while (index < max && aParts[index] === bParts[index]) {
    index += 1;
  }
  return index;
}

function getDependencyKind(matchedTerms: string[]): StyleDependencyKind {
  if (
    matchedTerms.some(
      (term) => term.includes('token') || term.includes('color') || term.includes('colour'),
    )
  ) {
    return 'token';
  }

  if (matchedTerms.some((term) => term.includes('theme'))) {
    return 'theme';
  }

  if (matchedTerms.some((term) => ['base', 'global', 'styles'].includes(term))) {
    return 'base_style';
  }

  if (matchedTerms.length > 0) {
    return 'asset';
  }

  return 'unknown';
}

function getDependencySourceType(
  entry: CanonicalStorybookEntry,
  matchedTerms: string[],
  evidence: StructuredEvidenceItem[],
): FoundationSourceType {
  if (matchedTerms.length === 0) {
    return 'unavailable';
  }

  const hasMetadataEvidence = evidence.some((item) => item.kind === 'dependency_signal_metadata');
  if (hasMetadataEvidence) {
    return entry.type === 'docs' ? 'structured_docs' : 'explicit_metadata';
  }

  return 'inferred_metadata';
}

function findDependencySignals(entry: CanonicalStorybookEntry): {
  matchedTerms: string[];
  evidence: StructuredEvidenceItem[];
  kind: StyleDependencyKind;
  sourceType: FoundationSourceType;
} {
  const fields = [entry.id, entry.title, entry.name, ...(entry.tags ?? [])].filter(
    (value) => value.length > 0,
  );
  const pathFields = [entry.importPath ?? '', entry.fileName ?? ''].filter(
    (value) => value.length > 0,
  );

  const matchedTerms = DEPENDENCY_SIGNAL_TERMS.filter(
    (term) =>
      fields.some((value) => fieldMatchesTerm(value, term)) ||
      pathFields.some((value) => fieldMatchesTerm(value, term)),
  );

  const evidence: StructuredEvidenceItem[] = [];
  for (const term of matchedTerms) {
    const fieldMatch = fields.find((value) => fieldMatchesTerm(value, term));
    if (fieldMatch) {
      evidence.push({ kind: 'dependency_signal_metadata', detail: fieldMatch });
      continue;
    }

    const pathMatch = pathFields.find((value) => fieldMatchesTerm(value, term));
    if (pathMatch) {
      evidence.push({ kind: 'dependency_signal_path', detail: pathMatch });
    }
  }

  const kind = getDependencyKind(matchedTerms);
  const sourceType = getDependencySourceType(entry, matchedTerms, evidence);

  return {
    matchedTerms,
    evidence,
    kind,
    sourceType,
  };
}

function parseStyleDependenciesArgs(
  rawArgs: unknown,
): { ok: true; componentPath: string } | { ok: false; error: CallToolResult } {
  if (!isRecord(rawArgs)) {
    return {
      ok: false,
      error: createToolError(
        'INVALID_INPUT',
        'componentPath is required and must be a non-empty string.',
      ),
    };
  }

  const allowedKeys = new Set(['componentPath']);
  const unknownKey = Object.keys(rawArgs).find((key) => !allowedKeys.has(key));
  if (unknownKey) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', `Unknown top-level property: ${unknownKey}.`),
    };
  }

  const componentPath =
    typeof rawArgs.componentPath === 'string' ? rawArgs.componentPath.trim() : '';
  if (componentPath.length === 0) {
    return {
      ok: false,
      error: createToolError(
        'INVALID_INPUT',
        'componentPath is required and must be a non-empty string.',
      ),
    };
  }

  return {
    ok: true,
    componentPath,
  };
}

/**
 * Discovers foundation-related entries using metadata-only signals.
 */
export async function discoverFoundationEntries(rawArgs: unknown): Promise<CallToolResult> {
  const parsedArgs = parseDiscoverFoundationArgs(rawArgs);
  if (!parsedArgs.ok) {
    return parsedArgs.error;
  }

  const catalog = await loadCatalogWithCache();
  if (!catalog.ok) {
    return createToolError(catalog.error.code, catalog.error.message, catalog.error.details);
  }

  const { entries, totalCandidates } = collectFoundationEntries(
    catalog.value.entries,
    parsedArgs.value,
  );

  const payload: DiscoverFoundationEntriesPayload = {
    resultType: entries.length > 0 ? 'foundations_found' : 'not_found',
    entries,
    guidance:
      'These are discovered catalog entries and metadata hints only, not authoritative token/color/spacing values or generated CSS. Verify in the design system docs/source before implementation.',
    meta: {
      totalCandidates,
      returned: entries.length,
      limit: parsedArgs.value.limit,
    },
  };

  addStaleMetadataToPayload(payload, catalog.cacheInfo);
  return toTextAndStructured(payload);
}

interface SpecializedFoundationToolConfig {
  toolName: string;
  category: FoundationCategory;
  fieldName: 'tokens' | 'colors' | 'typography' | 'spacing' | 'baseStyles' | 'themes';
  foundResultType: 'tokens_found' | 'colors_found' | 'guidance_found';
  guidance: string;
  includeTokenOverlap?: boolean;
}

function foundationEntryMatchesTerms(
  entry: Pick<FoundationEntryResult, 'id' | 'title' | 'name' | 'tags' | 'importPath' | 'fileName'>,
  terms: readonly string[],
): boolean {
  const metadataFields = [entry.id, entry.title, entry.name, ...entry.tags].filter(
    (value) => value.length > 0,
  );
  const pathFields = [entry.importPath ?? '', entry.fileName ?? ''].filter(
    (value) => value.length > 0,
  );

  return terms.some(
    (term) =>
      metadataFields.some((value) => fieldMatchesTerm(value, term)) ||
      pathFields.some((value) => fieldMatchesTerm(value, term)),
  );
}

function buildSpecializedPayload(
  config: SpecializedFoundationToolConfig,
  entries: FoundationEntryResult[],
  totalCandidates: number,
  limit: number,
): Record<string, unknown> {
  return {
    resultType: entries.length > 0 ? config.foundResultType : 'not_found',
    [config.fieldName]: entries,
    unavailable: entries.length === 0,
    guidance: config.guidance,
    meta: {
      totalCandidates,
      returned: entries.length,
      limit,
    },
  };
}

async function getSpecializedFoundationGuidance(
  rawArgs: unknown,
  config: SpecializedFoundationToolConfig,
): Promise<CallToolResult> {
  const parsedArgs = parseSpecializedFoundationArgs(config.toolName, rawArgs);
  if (!parsedArgs.ok) {
    return parsedArgs.error;
  }

  const catalog = await loadCatalogWithCache();
  if (!catalog.ok) {
    return createToolError(catalog.error.code, catalog.error.message, catalog.error.details);
  }

  const { entries: discoveredEntries, totalCandidates } = collectFoundationEntries(
    catalog.value.entries,
    {
      category: undefined,
      query: parsedArgs.value.query,
      limit: catalog.value.entries.length,
    },
  );

  const entries = discoveredEntries
    .filter((entry) => {
      if (entry.category === config.category) {
        return true;
      }

      if (!config.includeTokenOverlap) {
        return false;
      }

      return entry.category === 'tokens' && foundationEntryMatchesTerms(entry, COLOR_TERMS);
    })
    .slice(0, parsedArgs.value.limit);

  const payload = buildSpecializedPayload(config, entries, totalCandidates, parsedArgs.value.limit);

  addStaleMetadataToPayload(payload, catalog.cacheInfo);
  return toText(payload);
}

/**
 * Returns discovered design token guidance from structured metadata and docs signals.
 */
export async function getDesignTokens(rawArgs: unknown): Promise<CallToolResult> {
  const payload = await getSpecializedFoundationGuidance(rawArgs, {
    toolName: 'get_design_tokens',
    category: 'tokens',
    fieldName: 'tokens',
    foundResultType: 'tokens_found',
    guidance:
      'Token guidance is discovered from structured metadata/docs signals only. Verify authoritative token names and values in the design system docs/source.',
  });

  return payload;
}

/**
 * Returns discovered color guidance from structured metadata and docs signals.
 */
export async function getColorPalette(rawArgs: unknown): Promise<CallToolResult> {
  const payload = await getSpecializedFoundationGuidance(rawArgs, {
    toolName: 'get_color_palette',
    category: 'color',
    fieldName: 'colors',
    foundResultType: 'colors_found',
    includeTokenOverlap: true,
    guidance:
      'Color guidance is discovered from structured metadata/docs signals only. Verify authoritative palette values in the design system docs/source.',
  });

  return payload;
}

/**
 * Returns discovered typography guidance from structured metadata and docs signals.
 */
export async function getTypographyGuidance(rawArgs: unknown): Promise<CallToolResult> {
  const payload = await getSpecializedFoundationGuidance(rawArgs, {
    toolName: 'get_typography_guidance',
    category: 'typography',
    fieldName: 'typography',
    foundResultType: 'guidance_found',
    guidance:
      'Typography guidance is discovered from structured metadata/docs signals only. Verify authoritative type scales in the design system docs/source.',
  });

  return payload;
}

/**
 * Returns discovered spacing guidance from structured metadata and docs signals.
 */
export async function getSpacingGuidance(rawArgs: unknown): Promise<CallToolResult> {
  const payload = await getSpecializedFoundationGuidance(rawArgs, {
    toolName: 'get_spacing_guidance',
    category: 'spacing',
    fieldName: 'spacing',
    foundResultType: 'guidance_found',
    guidance:
      'Spacing guidance is discovered from structured metadata/docs signals only. Verify authoritative spacing scales in the design system docs/source.',
  });

  return payload;
}

/**
 * Returns discovered base-style guidance from structured metadata and docs signals.
 */
export async function getBaseStyleGuidance(rawArgs: unknown): Promise<CallToolResult> {
  const payload = await getSpecializedFoundationGuidance(rawArgs, {
    toolName: 'get_base_style_guidance',
    category: 'base_style',
    fieldName: 'baseStyles',
    foundResultType: 'guidance_found',
    guidance:
      'Base-style guidance is discovered from structured metadata/docs signals only. Verify authoritative global/base styles in the design system docs/source.',
  });

  return payload;
}

/**
 * Returns discovered theme usage guidance from structured metadata and docs signals.
 */
export async function getThemeUsageExamples(rawArgs: unknown): Promise<CallToolResult> {
  const payload = await getSpecializedFoundationGuidance(rawArgs, {
    toolName: 'get_theme_usage_examples',
    category: 'theme',
    fieldName: 'themes',
    foundResultType: 'guidance_found',
    guidance:
      'Theme usage guidance is discovered from structured metadata/docs signals only. Verify authoritative themes and usage patterns in the design system docs/source.',
  });

  return payload;
}

/**
 * Returns metadata-derived style dependency hints for a known component path.
 */
export async function getComponentStyleDependencies(rawArgs: unknown): Promise<CallToolResult> {
  const parsedArgs = parseStyleDependenciesArgs(rawArgs);
  if (!parsedArgs.ok) {
    return parsedArgs.error;
  }

  const targetComponentPath = normalizeText(parsedArgs.componentPath);

  const catalog = await loadCatalogWithCache();
  if (!catalog.ok) {
    return createToolError(catalog.error.code, catalog.error.message, catalog.error.details);
  }

  const component = catalog.value.components.find(
    (candidate) => normalizeText(candidate.componentPath) === targetComponentPath,
  );

  if (!component) {
    const payload: Record<string, unknown> = {
      componentPath: parsedArgs.componentPath,
      resultType: 'not_found',
      dependencies: [],
      guidance:
        'Unknown component path in current metadata catalog. Use list/search tools to find the canonical path first.',
      meta: {
        totalCandidates: catalog.value.entries.length,
        returned: 0,
      },
    };

    addStaleMetadataToPayload(payload, catalog.cacheInfo);
    return toTextAndStructured(payload);
  }

  const relatedEntryIds = new Set<string>([...component.storyIds, ...component.docsIds]);
  const componentEntries = catalog.value.entries.filter((entry) => relatedEntryIds.has(entry.id));

  const baseImportPaths = new Set<string>();
  for (const path of component.importPaths) {
    baseImportPaths.add(path);
  }
  for (const entry of componentEntries) {
    if (entry.importPath) {
      baseImportPaths.add(entry.importPath);
    }
  }

  // Heuristic: identify possible style dependencies by combining (1) shared import-path
  // directory prefix proximity to the target component and (2) foundation naming terms
  // in structured metadata fields (id/title/name/tags/importPath/fileName).
  const dependenciesByName = new Map<string, StyleDependencyHint>();
  for (const entry of catalog.value.entries) {
    if (!entry.importPath) {
      continue;
    }

    const maxSharedPrefix = [...baseImportPaths].reduce((currentMax, importPath) => {
      return Math.max(currentMax, sharedDirectoryPrefixLength(importPath, entry.importPath ?? ''));
    }, 0);

    const signals = findDependencySignals(entry);
    if (signals.matchedTerms.length === 0) {
      continue;
    }

    if (maxSharedPrefix < MIN_SHARED_PREFIX_DEPTH) {
      continue;
    }

    const evidence: StructuredEvidenceItem[] = [
      ...signals.evidence,
      {
        kind: 'shared_directory_prefix',
        detail: entry.importPath,
      },
    ];

    const dependency: StyleDependencyHint = {
      kind: signals.kind,
      name: entry.id,
      sourceType: signals.sourceType,
      evidence,
    };

    dependenciesByName.set(dependency.name, dependency);
  }

  const dependencies = [...dependenciesByName.values()];
  dependencies.sort((a, b) => {
    if (DEPENDENCY_KIND_SORT_ORDER[a.kind] !== DEPENDENCY_KIND_SORT_ORDER[b.kind]) {
      return DEPENDENCY_KIND_SORT_ORDER[a.kind] - DEPENDENCY_KIND_SORT_ORDER[b.kind];
    }
    return a.name.localeCompare(b.name);
  });

  const payload: GetComponentStyleDependenciesPayload = {
    componentPath: parsedArgs.componentPath,
    resultType: dependencies.length > 0 ? 'dependency_hints_found' : 'not_found',
    dependencies,
    guidance:
      'Dependencies are metadata-based hints only. Confirm actual style dependencies in the design system docs/source before implementation.',
    meta: {
      totalCandidates: catalog.value.entries.length,
      returned: dependencies.length,
    },
  };

  addStaleMetadataToPayload(payload, catalog.cacheInfo);
  return toTextAndStructured(payload);
}
