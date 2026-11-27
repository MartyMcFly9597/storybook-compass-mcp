import { isRecord } from './utils/is-record.js';
import type {
  RecommendationEvidence,
  RecommendationEvidenceItem,
  RecommendationEvidenceKind,
  StructuredEvidenceItem,
} from './contracts/evidence.js';

export type CanonicalEntryType = 'story' | 'docs';

export type StorybookSourceEndpoint = 'index.json' | 'stories.json';

export type SourceConfidence = 'low' | 'medium' | 'high';

export type {
  RecommendationEvidence,
  RecommendationEvidenceItem,
  RecommendationEvidenceKind,
  StructuredEvidenceItem,
};

export interface CanonicalStorybookEntry {
  id: string;
  type: CanonicalEntryType;
  title: string;
  name: string;
  componentPath: string | null;
  importPath: string | null;
  tags: string[];
  fileName: string | null;
  hasStructuredArgs: boolean;
  hasStructuredArgTypes: boolean;
  hasDocsEntry: boolean;
  hasStructuredDocsBody: boolean;
  sourceEndpoints: StorybookSourceEndpoint[];
  extractionNotes: string[];
  sourceConfidence: SourceConfidence;
}

export interface CanonicalComponentGroup {
  componentPath: string;
  title: string;
  storyIds: string[];
  docsIds: string[];
  tags: string[];
  importPaths: string[];
  fileNames: string[];
  hasDocsEntry: boolean;
}

export interface CanonicalCatalogMetadata {
  auditTimestamp: string;
  storybookBaseUrl: string;
  storybookVersionMarker: number | null;
}

export interface CanonicalCoverageSummary {
  totalEntries: number;
  withArgs: number;
  withArgTypes: number;
  docsEntries: number;
  withTags: number;
  withImportPath: number;
  argsCoverage: number;
  argTypesCoverage: number;
  docsCoverage: number;
  tagCoverage: number;
  importPathCoverage: number;
}

export interface CanonicalStorybookCatalog {
  metadata: CanonicalCatalogMetadata;
  coverage: CanonicalCoverageSummary;
  entries: CanonicalStorybookEntry[];
  components: CanonicalComponentGroup[];
}

export interface NormalizeEntryOptions {
  sourceEndpoints: StorybookSourceEndpoint[];
  hasDocsEntry?: boolean;
}

function toNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim());
}

function ratio(part: number, total: number): number {
  if (total <= 0) {
    return 0;
  }

  return part / total;
}

function sanitizeToken(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function dedupe<T>(values: T[]): T[] {
  return [...new Set(values)];
}

/**
 * Normalizes catalog-level metadata into the canonical metadata shape.
 */
export function createCanonicalCatalogMetadata(
  metadata: CanonicalCatalogMetadata,
): CanonicalCatalogMetadata {
  return {
    auditTimestamp: metadata.auditTimestamp,
    storybookBaseUrl: metadata.storybookBaseUrl,
    storybookVersionMarker: metadata.storybookVersionMarker,
  };
}

function deriveStorybookEntryType(rawType: string | null): CanonicalEntryType {
  return rawType === 'docs' ? 'docs' : 'story';
}

function deriveStorybookEntryName(type: CanonicalEntryType, rawName: string | null): string {
  return rawName ?? (type === 'docs' ? 'Unknown docs' : 'Unknown story');
}

function deriveStorybookEntryComponentPath(
  rawComponentPath: unknown,
  title: string,
): string | null {
  if (rawComponentPath === null) {
    return null;
  }

  const componentPath = toNonEmptyString(rawComponentPath);
  if (componentPath) {
    return componentPath;
  }

  return title.startsWith('Unknown ') ? null : title;
}

function buildStorybookEntryNotes(params: {
  rawType: string | null;
  hasRawTitle: boolean;
  hasRawName: boolean;
  hasRawId: boolean;
  hasImportPath: boolean;
  hasTags: boolean;
}): string[] {
  const notes: string[] = [];

  if (!params.rawType) {
    notes.push('Missing type; defaulted to story.');
  } else if (params.rawType !== 'story' && params.rawType !== 'docs') {
    notes.push(`Unsupported type ${params.rawType}; defaulted to story.`);
  }

  if (!params.hasRawTitle) {
    notes.push('Missing title; applied fallback title.');
  }

  if (!params.hasRawName) {
    notes.push('Missing name; applied fallback name.');
  }

  if (!params.hasRawId) {
    notes.push('Missing id; generated a deterministic fallback id.');
  }

  if (!params.hasImportPath) {
    notes.push('Import path unavailable in structured source data.');
  }

  if (!params.hasTags) {
    notes.push('Tags unavailable in structured source data.');
  }

  return notes;
}

/**
 * Converts a raw Storybook entry into the canonical entry model with safe defaults.
 */
export function normalizeStorybookEntry(
  raw: unknown,
  options: NormalizeEntryOptions,
): CanonicalStorybookEntry {
  const record = isRecord(raw) ? raw : {};

  const rawType = toNonEmptyString(record.type);
  const type = deriveStorybookEntryType(rawType);

  const title = toNonEmptyString(record.title) ?? `Unknown ${type} title`;

  const rawName = toNonEmptyString(record.name);
  const name = deriveStorybookEntryName(type, rawName);

  const rawId = toNonEmptyString(record.id);
  const id = rawId ?? `unknown-entry-${sanitizeToken([title, name, type].join('-')) || 'fallback'}`;

  const componentPath = deriveStorybookEntryComponentPath(record.componentPath, title);

  const importPath = record.importPath === null ? null : toNonEmptyString(record.importPath);

  const tags = toStringArray(record.tags);

  const fileName = record.fileName === null ? null : toNonEmptyString(record.fileName);

  const hasStructuredArgs = record.hasStructuredArgs === true;
  const hasStructuredArgTypes = record.hasStructuredArgTypes === true;
  const hasStructuredDocsBody = record.hasStructuredDocsBody === true;
  const hasDocsEntry = options.hasDocsEntry ?? type === 'docs';

  const extractionNotes = dedupe([
    ...buildStorybookEntryNotes({
      rawType,
      hasRawTitle: toNonEmptyString(record.title) !== null,
      hasRawName: rawName !== null,
      hasRawId: rawId !== null,
      hasImportPath: importPath !== null,
      hasTags: tags.length > 0,
    }),
    ...toStringArray(record.extractionNotes),
  ]);
  const sourceEndpoints = dedupe(options.sourceEndpoints);
  let sourceConfidence: SourceConfidence = 'low';
  if (sourceEndpoints.length >= 2) {
    sourceConfidence = 'high';
  } else if (sourceEndpoints.length === 1) {
    sourceConfidence = 'medium';
  }

  return {
    id,
    type,
    title,
    name,
    componentPath,
    importPath,
    tags,
    fileName,
    hasStructuredArgs,
    hasStructuredArgTypes,
    hasDocsEntry,
    hasStructuredDocsBody,
    sourceEndpoints,
    extractionNotes,
    sourceConfidence,
  };
}

/**
 * Computes coverage metrics for normalized Storybook entries.
 */
export function summarizeCoverage(entries: CanonicalStorybookEntry[]): CanonicalCoverageSummary {
  const totalEntries = entries.length;
  const withArgs = entries.filter((entry) => entry.hasStructuredArgs).length;
  const withArgTypes = entries.filter((entry) => entry.hasStructuredArgTypes).length;
  const docsEntries = entries.filter((entry) => entry.type === 'docs').length;
  const withTags = entries.filter((entry) => entry.tags.length > 0).length;
  const withImportPath = entries.filter((entry) => entry.importPath !== null).length;

  return {
    totalEntries,
    withArgs,
    withArgTypes,
    docsEntries,
    withTags,
    withImportPath,
    argsCoverage: ratio(withArgs, totalEntries),
    argTypesCoverage: ratio(withArgTypes, totalEntries),
    docsCoverage: ratio(docsEntries, totalEntries),
    tagCoverage: ratio(withTags, totalEntries),
    importPathCoverage: ratio(withImportPath, totalEntries),
  };
}

function createComponentGroup(entry: CanonicalStorybookEntry): CanonicalComponentGroup {
  const componentPath = entry.componentPath ?? entry.title;

  return {
    componentPath,
    title: entry.title,
    storyIds: entry.type === 'story' ? [entry.id] : [],
    docsIds: entry.type === 'docs' ? [entry.id] : [],
    tags: [...entry.tags],
    importPaths: entry.importPath ? [entry.importPath] : [],
    fileNames: entry.fileName ? [entry.fileName] : [],
    hasDocsEntry: entry.hasDocsEntry || entry.type === 'docs',
  };
}

function mergeComponentGroup(
  existing: CanonicalComponentGroup,
  entry: CanonicalStorybookEntry,
): void {
  if (entry.type === 'story') {
    existing.storyIds = dedupe([...existing.storyIds, entry.id]);
  }

  if (entry.type === 'docs') {
    existing.docsIds = dedupe([...existing.docsIds, entry.id]);
  }

  existing.tags = dedupe([...existing.tags, ...entry.tags]);

  if (entry.importPath) {
    existing.importPaths = dedupe([...existing.importPaths, entry.importPath]);
  }

  if (entry.fileName) {
    existing.fileNames = dedupe([...existing.fileNames, entry.fileName]);
  }

  existing.hasDocsEntry = existing.hasDocsEntry || entry.hasDocsEntry || entry.type === 'docs';
}

/**
 * Groups canonical entries into component-level aggregates.
 */
export function groupEntriesByComponent(
  entries: CanonicalStorybookEntry[],
): CanonicalComponentGroup[] {
  const groups = new Map<string, CanonicalComponentGroup>();

  for (const entry of entries) {
    const componentPath = entry.componentPath ?? entry.title;
    const existing = groups.get(componentPath);

    if (existing) {
      mergeComponentGroup(existing, entry);
      continue;
    }

    groups.set(componentPath, createComponentGroup(entry));
  }

  return [...groups.values()];
}

/**
 * Builds the canonical catalog shape from normalized metadata and entries.
 */
export function createCanonicalStorybookCatalog(
  metadata: CanonicalCatalogMetadata,
  entries: CanonicalStorybookEntry[],
): CanonicalStorybookCatalog {
  return {
    metadata: createCanonicalCatalogMetadata(metadata),
    coverage: summarizeCoverage(entries),
    entries,
    components: groupEntriesByComponent(entries),
  };
}
